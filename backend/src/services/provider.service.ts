import { Types, type PipelineStage } from 'mongoose';
import { ProviderProfile, ServiceCategory, ServiceListing, User } from '../models';
import { ApiError } from '../utils/ApiError';
import { escapeRegex } from '../utils/misc';
import { dayOfWeek } from '../utils/time';
import type {
  ListingInput,
  ListingListQuery,
  ProviderListQuery,
  ProviderProfileInput,
} from '../validators/provider.validators';
import { getDaySlots } from './availability.service';

/* ------------------------------------------------------------------ */
/* Own profile                                                         */
/* ------------------------------------------------------------------ */
export async function getOwnProfile(userId: string) {
  let profile = await ProviderProfile.findOne({ userId });
  if (!profile) {
    // Self-heal: a provider whose profile document is missing gets a pending one.
    const user = await User.findById(userId).select('name');
    if (!user) throw ApiError.notFound('User not found');
    profile = await ProviderProfile.create({ userId, displayName: user.name, approvalStatus: 'PENDING' });
  }
  return profile;
}

export async function upsertOwnProfile(userId: string, input: ProviderProfileInput) {
  const profile = await getOwnProfile(userId);
  profile.displayName = input.displayName;
  profile.bio = input.bio;
  profile.experienceYears = input.experienceYears;
  profile.serviceAreas = input.serviceAreas;
  profile.profileImageUrl = input.profileImageUrl || undefined;
  // approvalStatus is deliberately NOT editable here (only admins change it).
  await profile.save();
  return profile;
}

/* ------------------------------------------------------------------ */
/* Own listings                                                        */
/* ------------------------------------------------------------------ */
async function assertActiveCategory(categoryId: string) {
  const category = await ServiceCategory.findById(categoryId);
  if (!category) throw ApiError.badRequest('Selected category does not exist', 'CATEGORY_NOT_FOUND');
  if (!category.isActive) throw ApiError.badRequest('Selected category is not active', 'CATEGORY_INACTIVE');
}

export async function createListing(providerId: string, input: ListingInput) {
  await assertActiveCategory(input.categoryId);
  return ServiceListing.create({ ...input, providerId });
}

export async function listOwnListings(providerId: string, query: ListingListQuery) {
  const filter: Record<string, unknown> = { providerId };
  if (query.isActive !== undefined) filter.isActive = query.isActive;
  const [items, total] = await Promise.all([
    ServiceListing.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    ServiceListing.countDocuments(filter),
  ]);
  return { items, total };
}

async function getOwnedListing(providerId: string, listingId: string) {
  const listing = await ServiceListing.findById(listingId);
  if (!listing) throw ApiError.notFound('Service listing not found');
  if (String(listing.providerId) !== providerId) {
    throw ApiError.forbidden('You can only manage your own service listings');
  }
  return listing;
}

export async function updateListing(providerId: string, listingId: string, input: ListingInput) {
  const listing = await getOwnedListing(providerId, listingId);
  if (String(listing.categoryId) !== input.categoryId) await assertActiveCategory(input.categoryId);
  listing.set({
    categoryId: input.categoryId,
    title: input.title,
    description: input.description,
    baseRate: input.baseRate,
    rateUnit: input.rateUnit,
    isActive: input.isActive,
  });
  await listing.save();
  return listing;
}

/** DELETE is a soft delete: past requests keep their reference to the listing. */
export async function deactivateListing(providerId: string, listingId: string) {
  const listing = await getOwnedListing(providerId, listingId);
  listing.isActive = false;
  await listing.save();
  return listing;
}

/* ------------------------------------------------------------------ */
/* Public discovery                                                    */
/* ------------------------------------------------------------------ */
export async function searchProviders(query: ProviderListQuery) {
  const { page, limit } = query;
  const categories = await ServiceCategory.find({ isActive: true }).select('name');
  const activeCategoryIds = categories.map((c) => c._id);
  const empty = { items: [] as unknown[], total: 0 };

  const and: Record<string, unknown>[] = [{ approvalStatus: 'APPROVED' }];

  if (query.category) {
    const wanted = new Types.ObjectId(query.category);
    if (!activeCategoryIds.some((id) => id.equals(wanted))) return empty;
    const providerIds = await ServiceListing.distinct('providerId', { isActive: true, categoryId: wanted });
    and.push({ userId: { $in: providerIds } });
  }

  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    const matchingCategoryIds = categories.filter((c) => rx.test(c.name)).map((c) => c._id);
    const providerIds = await ServiceListing.distinct('providerId', {
      isActive: true,
      categoryId: { $in: activeCategoryIds },
      $or: [{ title: rx }, { description: rx }, { categoryId: { $in: matchingCategoryIds } }],
    });
    and.push({ $or: [{ displayName: rx }, { userId: { $in: providerIds } }] });
  }

  if (query.area) {
    and.push({ serviceAreas: new RegExp(escapeRegex(query.area), 'i') });
  }

  if (query.date) {
    // Approximate "available on" filter: works that weekday and the date is not fully blocked.
    // Exact per-slot availability (including bookings) is shown on the provider page.
    and.push({ 'availability.weekly': { $elemMatch: { dayOfWeek: dayOfWeek(query.date), 'slots.0': { $exists: true } } } });
    and.push({ 'availability.blockedDates': { $not: { $elemMatch: { date: query.date, slots: { $size: 0 } } } } });
  }

  const pipeline: PipelineStage[] = [
    { $match: { $and: and } },
    // Public discovery must exclude suspended accounts even if the profile is still APPROVED.
    {
      $lookup: {
        from: User.collection.name,
        localField: 'userId',
        foreignField: '_id',
        as: 'account',
        pipeline: [{ $match: { accountStatus: 'ACTIVE' } }, { $project: { _id: 1 } }],
      },
    },
    { $match: { 'account.0': { $exists: true } } },
    { $sort: { displayName: query.sort === 'name_desc' ? -1 : 1, _id: 1 } },
    {
      $facet: {
        items: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $lookup: {
              from: ServiceListing.collection.name,
              let: { uid: '$userId' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ['$providerId', '$$uid'] },
                        { $eq: ['$isActive', true] },
                        { $in: ['$categoryId', activeCategoryIds] },
                      ],
                    },
                  },
                },
                { $sort: { createdAt: 1 } },
                { $limit: 6 },
                { $project: { _id: 0, id: '$_id', title: 1, categoryId: 1, baseRate: 1, rateUnit: 1 } },
              ],
              as: 'services',
            },
          },
          {
            $project: {
              _id: 0,
              id: '$userId',
              displayName: 1,
              bio: 1,
              experienceYears: 1,
              serviceAreas: 1,
              profileImageUrl: 1,
              services: 1,
            },
          },
        ],
        total: [{ $count: 'count' }],
      },
    },
  ];

  const [result] = await ProviderProfile.aggregate<{ items: unknown[]; total: { count: number }[] }>(pipeline).collation({
    locale: 'en',
    strength: 2,
  });
  return { items: result?.items ?? [], total: result?.total[0]?.count ?? 0 };
}

async function assertPublicProvider(providerId: string) {
  const [profile, user] = await Promise.all([
    ProviderProfile.findOne({ userId: providerId, approvalStatus: 'APPROVED' }),
    User.findOne({ _id: providerId, role: 'PROVIDER', accountStatus: 'ACTIVE' }).select('_id'),
  ]);
  if (!profile || !user) throw ApiError.notFound('Provider not found');
  return profile;
}

export async function getPublicProvider(providerId: string) {
  const profile = await assertPublicProvider(providerId);
  const categories = await ServiceCategory.find({ isActive: true }).select('name');
  const nameById = new Map(categories.map((c) => [String(c._id), c.name]));

  const listings = await ServiceListing.find({
    providerId,
    isActive: true,
    categoryId: { $in: categories.map((c) => c._id) },
  }).sort({ createdAt: 1 });

  return {
    id: providerId,
    displayName: profile.displayName,
    bio: profile.bio,
    experienceYears: profile.experienceYears,
    serviceAreas: profile.serviceAreas,
    profileImageUrl: profile.profileImageUrl ?? null,
    workingDays: profile.availability.weekly.filter((d) => d.slots.length > 0).map((d) => d.dayOfWeek).sort(),
    services: listings.map((l) => ({
      id: l.id as string,
      title: l.title,
      description: l.description,
      baseRate: l.baseRate,
      rateUnit: l.rateUnit,
      category: { id: String(l.categoryId), name: nameById.get(String(l.categoryId)) ?? 'Service' },
    })),
  };
}

export async function getPublicDaySlots(providerId: string, dateKey: string) {
  const profile = await assertPublicProvider(providerId);
  return getDaySlots(profile.availability, providerId, dateKey);
}
