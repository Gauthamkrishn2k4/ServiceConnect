'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Role } from '@/types';

interface NavItem {
  href: string;
  label: string;
  /** exact match only (for overview pages that prefix other routes) */
  exact?: boolean;
}

const NAV: Record<Role, NavItem[]> = {
  CUSTOMER: [
    { href: '/dashboard/customer', label: 'Overview', exact: true },
    { href: '/dashboard/customer/requests', label: 'My requests' },
    { href: '/providers', label: 'Find providers', exact: true },
    { href: '/dashboard/profile', label: 'Account' },
  ],
  PROVIDER: [
    { href: '/dashboard/provider', label: 'Overview', exact: true },
    { href: '/dashboard/provider/requests', label: 'Requests' },
    { href: '/dashboard/provider/services', label: 'Services' },
    { href: '/dashboard/provider/availability', label: 'Availability' },
    { href: '/dashboard/provider/profile', label: 'Business profile' },
    { href: '/dashboard/profile', label: 'Account' },
  ],
  ADMIN: [
    { href: '/dashboard/admin', label: 'Overview', exact: true },
    { href: '/dashboard/admin/users', label: 'Users' },
    { href: '/dashboard/admin/categories', label: 'Categories' },
    { href: '/dashboard/admin/requests', label: 'Requests' },
    { href: '/dashboard/profile', label: 'Account' },
  ],
};

export function DashboardNav({ role }: { role: Role }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Dashboard" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      <ul className="flex gap-1 whitespace-nowrap lg:flex-col">
        {NAV[role].map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                  active ? 'bg-brand-50 text-brand-800' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
