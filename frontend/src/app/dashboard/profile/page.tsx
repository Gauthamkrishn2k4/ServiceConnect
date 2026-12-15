import type { Metadata } from 'next';
import { requireSession } from '@/lib/auth';
import { AccountForm } from '@/components/auth/AccountForm';
import { Card, PageHeader } from '@/components/ui/Card';

export const metadata: Metadata = { title: 'My account', description: 'Update your contact details.' };

export default async function AccountPage() {
  const { user } = await requireSession();
  return (
    <div className="max-w-2xl">
      <PageHeader title="My account" description="Your contact details. Your phone number is only shared after a request is accepted." />
      <Card>
        <AccountForm user={user} />
      </Card>
    </div>
  );
}
