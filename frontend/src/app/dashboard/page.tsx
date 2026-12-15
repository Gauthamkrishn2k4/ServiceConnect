import { redirect } from 'next/navigation';
import { requireSession, ROLE_HOME } from '@/lib/auth';

export default async function DashboardIndex() {
  const { user } = await requireSession();
  redirect(ROLE_HOME[user.role]);
}
