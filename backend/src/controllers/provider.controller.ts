import { asyncHandler, currentUser } from '../utils/asyncHandler';
import { pageMeta, sendSuccess } from '../utils/response';
import * as providerService from '../services/provider.service';
import * as availabilityService from '../services/availability.service';
import type {
  AvailabilityInput,
  ListingInput,
  ListingListQuery,
  ProviderListQuery,
  ProviderProfileInput,
} from '../validators/provider.validators';

/* ------------------------------ public ------------------------------ */
export const search = asyncHandler(async (req, res) => {
  const query = req.query as unknown as ProviderListQuery;
  const { items, total } = await providerService.searchProviders(query);
  sendSuccess(res, items, { meta: pageMeta(query.page, query.limit, total) });
});

export const publicProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, await providerService.getPublicProvider(req.params.id as string));
});

export const publicDaySlots = asyncHandler(async (req, res) => {
  const { date } = req.query as unknown as { date: string };
  sendSuccess(res, await providerService.getPublicDaySlots(req.params.id as string, date));
});

/* ------------------------------ profile ----------------------------- */
export const getProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, await providerService.getOwnProfile(currentUser(req).id));
});

export const upsertProfile = asyncHandler(async (req, res) => {
  const profile = await providerService.upsertOwnProfile(currentUser(req).id, req.body as ProviderProfileInput);
  sendSuccess(res, profile, { message: 'Profile saved' });
});

/* ------------------------------ listings ---------------------------- */
export const createListing = asyncHandler(async (req, res) => {
  const listing = await providerService.createListing(currentUser(req).id, req.body as ListingInput);
  sendSuccess(res, listing, { status: 201, message: 'Service listing created' });
});

export const listListings = asyncHandler(async (req, res) => {
  const query = req.query as unknown as ListingListQuery;
  const { items, total } = await providerService.listOwnListings(currentUser(req).id, query);
  sendSuccess(res, items, { meta: pageMeta(query.page, query.limit, total) });
});

export const updateListing = asyncHandler(async (req, res) => {
  const listing = await providerService.updateListing(
    currentUser(req).id,
    req.params.id as string,
    req.body as ListingInput,
  );
  sendSuccess(res, listing, { message: 'Service listing updated' });
});

export const deactivateListing = asyncHandler(async (req, res) => {
  const listing = await providerService.deactivateListing(currentUser(req).id, req.params.id as string);
  sendSuccess(res, listing, { message: 'Service listing deactivated' });
});

/* ---------------------------- availability -------------------------- */
export const getAvailability = asyncHandler(async (req, res) => {
  sendSuccess(res, await availabilityService.getOwnAvailability(currentUser(req).id));
});

export const updateAvailability = asyncHandler(async (req, res) => {
  const availability = await availabilityService.updateOwnAvailability(
    currentUser(req).id,
    req.body as AvailabilityInput,
  );
  sendSuccess(res, availability, { message: 'Availability updated' });
});
