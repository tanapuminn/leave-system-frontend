'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface NavbarProps {
  user: { full_name: string; role: string } | null;
}

const roleLabel: Record<string, string> = {
  teacher:            'ครู',
  head_of_department: 'หัวหน้าหมวด',
  vice_director:      'รองผู้อำนวยการ',
  director:           'ผู้อำนวยการ',
  admin:              'ผู้ดูแลระบบ',
};

export default function Navbar({ user }: NavbarProps) {
  const router   = useRouter();
  const supabase = createClient();

  const [perms, setPerms]           = useState<Set<string>>(new Set());
  const [pendingCount, setPendingCount] = useState(0);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!user?.role) return;

    // admin always has full access — no DB fetch needed
    if (isAdmin) {
      setPerms(new Set([
        'menu.pending',
        'menu.approval_history',
        'menu.admin.users',
        'menu.admin.approval',
        'menu.admin.holidays',
        'menu.admin.permissions',
      ]));
      return;
    }

    supabase
      .from('role_permissions')
      .select('permission, enabled')
      .eq('role', user.role)
      .then(({ data }) => {
        setPerms(new Set((data ?? []).filter((p: any) => p.enabled).map((p: any) => p.permission)));
      });
  }, [user?.role]);

  useEffect(() => {
    if (!perms.has('menu.pending')) return;
    supabase
      .from('leave_requests')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending')
      .then(({ count }) => setPendingCount(count ?? 0));
  }, [perms]);

  async function handleSignOut() {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Sign out failed, redirecting to login anyway', err);
    } finally {
      router.push('/login');
      router.refresh();
    }
  }

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 flex items-center justify-between h-16">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="font-bold text-blue-700 text-lg">
            ระบบวันลา
          </Link>
          <Link href="/dashboard" className="text-sm text-gray-600 hover:text-blue-600">
            ใบลาของฉัน
          </Link>
          <Link href="/leave/new" className="text-sm text-gray-600 hover:text-blue-600">
            ยื่นใบลา
          </Link>

          {perms.has('menu.pending') && (
            <Link href="/pending" className="text-sm text-gray-600 hover:text-blue-600 flex items-center gap-1.5">
              รออนุมัติ
              {pendingCount > 0 && (
                <span className="bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center leading-none">
                  {pendingCount > 99 ? '99+' : pendingCount}
                </span>
              )}
            </Link>
          )}
          {perms.has('menu.approval_history') && (
            <Link href="/approval-history" className="text-sm text-gray-600 hover:text-blue-600">
              ประวัติอนุมัติ
            </Link>
          )}
          {perms.has('menu.admin.users') && (
            <Link href="/admin/users" className="text-sm text-gray-600 hover:text-blue-600">
              จัดการผู้ใช้
            </Link>
          )}
          {perms.has('menu.admin.approval') && (
            <Link href="/admin/approval" className="text-sm text-gray-600 hover:text-blue-600">
              ลำดับอนุมัติ
            </Link>
          )}
          {perms.has('menu.admin.holidays') && (
            <Link href="/admin/holidays" className="text-sm text-gray-600 hover:text-blue-600">
              วันหยุดราชการ
            </Link>
          )}
          {perms.has('menu.admin.permissions') && (
            <Link href="/admin/permissions" className="text-sm text-gray-600 hover:text-blue-600">
              สิทธิ์ระบบ
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <span className="text-sm text-gray-700">
              {user.full_name}{' '}
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                {roleLabel[user.role] ?? user.role}
              </span>
            </span>
          )}
          <button
            onClick={handleSignOut}
            className="text-sm text-gray-500 hover:text-red-600 transition-colors"
          >
            ออกจากระบบ
          </button>
        </div>
      </div>
    </nav>
  );
}
