import type { Metadata } from 'next';
import { getAdminCategories } from '@/lib/data';
import { PageHeader } from '@/components/ui/Card';
import { CategoriesManager } from '@/components/admin/CategoriesManager';

export const metadata: Metadata = { title: 'Manage categories', description: 'Create and manage service categories.' };

export default async function AdminCategoriesPage() {
  const categories = await getAdminCategories();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Service categories" description="Inactive categories disappear from public pages and cannot be booked." />
      <CategoriesManager categories={categories} />
    </div>
  );
}
