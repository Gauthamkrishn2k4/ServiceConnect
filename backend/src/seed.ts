/**
 * Idempotent seed script.
 *   npm run seed        -> default categories + admin (if ADMIN_EMAIL / ADMIN_PASSWORD are set)
 *   npm run seed:demo   -> additionally creates a demo customer and an approved demo provider
 *                          (demo passwords are printed; never run --demo against production data)
 */
import bcrypt from 'bcryptjs';
import { env } from './config/env';
import { connectDb, disconnectDb } from './config/db';
import { ProviderProfile, ServiceCategory, ServiceListing, User } from './models';

const CATEGORIES = [
  { name: 'Plumbing', description: 'Leaks, pipe repair, fittings and installations' },
  { name: 'Electrical Work', description: 'Wiring, switches, lighting and fault finding' },
  { name: 'Cleaning', description: 'Home, kitchen and deep cleaning services' },
  { name: 'Appliance Repair', description: 'Washing machines, refrigerators, ACs and more' },
  { name: 'Painting', description: 'Interior and exterior painting and touch-ups' },
  { name: 'Carpentry', description: 'Furniture repair, fittings and custom woodwork' },
];

async function seedCategories() {
  for (const c of CATEGORIES) {
    await ServiceCategory.updateOne(
      { name: c.name },
      { $setOnInsert: { ...c, isActive: true } },
      { upsert: true, collation: { locale: 'en', strength: 2 } },
    );
  }
  console.log(`Categories ensured (${CATEGORIES.length})`);
}

async function seedAdmin() {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    console.log('ADMIN_EMAIL / ADMIN_PASSWORD not set - skipping admin creation');
    return;
  }
  const email = env.ADMIN_EMAIL.toLowerCase();
  if (await User.exists({ email })) {
    console.log(`Admin ${email} already exists`);
    return;
  }
  await User.create({
    name: env.ADMIN_NAME || 'Platform Admin',
    email,
    passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 12),
    role: 'ADMIN',
  });
  console.log(`Admin created: ${email}`);
}

async function seedDemo() {
  const demoPassword = 'Demo12345';
  const hash = await bcrypt.hash(demoPassword, 12);

  if (!(await User.exists({ email: 'customer@demo.test' }))) {
    await User.create({ name: 'Demo Customer', email: 'customer@demo.test', passwordHash: hash, role: 'CUSTOMER', phone: '+91 90000 00001' });
  }

  let provider = await User.findOne({ email: 'provider@demo.test' });
  if (!provider) {
    provider = await User.create({ name: 'Demo Provider', email: 'provider@demo.test', passwordHash: hash, role: 'PROVIDER', phone: '+91 90000 00002' });
  }

  const weekdaySlots = ['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00'];
  await ProviderProfile.updateOne(
    { userId: provider._id },
    {
      $set: {
        displayName: 'Ravi Kumar - Home Services',
        bio: 'Licensed plumber and electrician with a decade of experience across Kochi.',
        experienceYears: 10,
        serviceAreas: ['kochi', 'edappally', 'kakkanad'],
        approvalStatus: 'APPROVED',
        availability: {
          weekly: [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, slots: weekdaySlots })),
          blockedDates: [],
        },
      },
      $setOnInsert: { userId: provider._id },
    },
    { upsert: true },
  );

  const plumbing = await ServiceCategory.findOne({ name: 'Plumbing' }).collation({ locale: 'en', strength: 2 });
  const electrical = await ServiceCategory.findOne({ name: 'Electrical Work' }).collation({ locale: 'en', strength: 2 });
  if (plumbing && !(await ServiceListing.exists({ providerId: provider._id, title: 'Leak repair' }))) {
    await ServiceListing.create({ providerId: provider._id, categoryId: plumbing._id, title: 'Leak repair', description: 'Tap, pipe and flush-tank leak repair with parts quoted upfront.', baseRate: 499, rateUnit: 'FIXED' });
  }
  if (electrical && !(await ServiceListing.exists({ providerId: provider._id, title: 'Electrical fault finding' }))) {
    await ServiceListing.create({ providerId: provider._id, categoryId: electrical._id, title: 'Electrical fault finding', description: 'Diagnosis of tripping breakers, dead sockets and faulty wiring.', baseRate: 350, rateUnit: 'PER_HOUR' });
  }
  console.log(`Demo users ready: customer@demo.test / provider@demo.test (password: ${demoPassword})`);
}

async function main() {
  await connectDb();
  await seedCategories();
  await seedAdmin();
  if (process.argv.includes('--demo')) await seedDemo();
  await disconnectDb();
}

main().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDb().catch(() => undefined);
  process.exit(1);
});
