import type { Metadata } from 'next';
import { firstParam, positiveInt } from '@/lib/format';
import { getAdminUsers } from '@/lib/data';
import { PageHeader } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { UsersTable } from '@/components/admin/UsersTable';

export const metadata: Metadata = { title: 'Manage users', description: 'Review providers and manage accounts.' };

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const filters = { role: firstParam(sp.role), accountStatus: firstParam(sp.accountStatus), q: firstParam(sp.q) };
  const page = positiveInt(firstParam(sp.page));
  const result = await getAdminUsers({ ...filters, page, limit: 15 });

  const field = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';

  return (
    <div>
      <PageHeader title="Users" description="Approve provider accounts and suspend or reactivate users." />

      {/* Plain GET form: works without client JS and keeps filters in the URL */}
      <form method="get" role="search" className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="q" className="mb-1 block text-xs font-semibold text-slate-500">Name or email</label>
          <input id="q" name="q" defaultValue={filters.q} maxLength={80} className={field} />
        </div>
        <div>
          <label htmlFor="role" className="mb-1 block text-xs font-semibold text-slate-500">Role</label>
          <select id="role" name="role" defaultValue={filters.role ?? ''} className={field}>
            <option value="">All roles</option>
            <option value="CUSTOMER">Customers</option>
            <option value="PROVIDER">Providers</option>
            <option value="ADMIN">Admins</option>
          </select>
        </div>
        <div>
          <label htmlFor="accountStatus" className="mb-1 block text-xs font-semibold text-slate-500">Account</label>
          <select id="accountStatus" name="accountStatus" defaultValue={filters.accountStatus ?? ''} className={field}>
            <option value="">Any status</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          Filter
        </button>
      </form>

      <UsersTable users={result.items} />
      <Pagination meta={result.meta} basePath="/dashboard/admin/users" params={filters} />
    </div>
  );
}
