import type { Metadata } from 'next';
import { getProviderProfile } from '@/lib/data';
import { ApprovalBadge } from '@/components/ui/Badge';
import { Card, PageHeader } from '@/components/ui/Card';
import { ProviderProfileForm } from '@/components/provider-dashboard/ProviderProfileForm';

export const metadata: Metadata = { title: 'Business profile', description: 'Your public provider profile.' };

export default async function ProviderProfilePage() {
  const profile = await getProviderProfile();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Business profile" description="This is what customers see on your public page." action={<ApprovalBadge status={profile.approvalStatus} />} />
      <Card>
        <ProviderProfileForm profile={profile} />
      </Card>
    </div>
  );
}
