import { roleFor } from '@/modules/admin/access';
import { session } from '@/modules/auth/session';
import { redirect } from 'next/navigation';
import Workspace from './workspace';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const account = await session();
  if (!account) redirect('/login');
  const view = await searchParams;
  return <Workspace name={account.user.name} staff={(await roleFor(account.user.id)) !== 'user'} initialGroups={view.view === 'groups'}/>;
}
