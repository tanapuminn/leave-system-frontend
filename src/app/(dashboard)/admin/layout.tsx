import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single();

  // admin role always has full access
  if (profile?.role === 'admin') return <>{children}</>;

  // other roles: allow if they have at least one admin menu permission enabled
  const { data: perms } = await supabase
    .from('role_permissions')
    .select('permission')
    .eq('role', profile?.role ?? '')
    .like('permission', 'menu.admin.%')
    .eq('enabled', true)
    .limit(1);

  if (!perms?.length) redirect('/dashboard');

  return <>{children}</>;
}
