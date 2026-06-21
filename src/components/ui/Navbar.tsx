'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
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
  const pathname = usePathname();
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
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const menuItems = [
    { href: '/dashboard', label: 'หน้าหลัก' },
    { href: '/leave/new', label: 'ยื่นใบลา' },
  ];

  const adminItems = [
    perms.has('menu.admin.users') && { href: '/admin/users', label: 'จัดการผู้ใช้' },
    perms.has('menu.admin.approval') && { href: '/admin/approval', label: 'ลำดับอนุมัติ' },
    perms.has('menu.admin.holidays') && { href: '/admin/holidays', label: 'วันหยุดราชการ' },
    perms.has('menu.admin.permissions') && { href: '/admin/permissions', label: 'สิทธิ์ระบบ' },
  ].filter(Boolean) as { href: string; label: string }[];

  function linkClass(href: string) {
    const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
    return `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
      active
        ? 'bg-blue-600 text-white shadow-sm shadow-blue-200'
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`;
  }

  return (
    <aside className="border-b border-gray-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:flex-col lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between gap-4 border-b border-gray-100 px-4 py-4 lg:block lg:px-5 lg:py-6">
        <Link href="/dashboard" className="block">
          <p className="text-lg font-bold text-blue-700">ระบบวันลา</p>
          <p className="mt-0.5 text-xs font-medium text-gray-400">Leave Management</p>
        </Link>

        {user && (
          <div className="text-right lg:mt-6 lg:text-left">
            <p className="max-w-40 truncate text-sm font-bold text-gray-800 lg:max-w-full">{user.full_name}</p>
            <span className="mt-1 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
              {roleLabel[user.role] ?? user.role}
            </span>
          </div>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto px-4 py-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:px-4 lg:py-5">
        {menuItems.map((item) => (
          <Link key={item.href} href={item.href} className={`${linkClass(item.href)} whitespace-nowrap`}>
            {item.label}
          </Link>
        ))}

        {perms.has('menu.pending') && (
          <Link href="/pending" className={`${linkClass('/pending')} whitespace-nowrap`}>
            <span>รออนุมัติ</span>
            {pendingCount > 0 && (
              <span className="ml-3 rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold leading-none text-white">
                {pendingCount > 99 ? '99+' : pendingCount}
              </span>
            )}
          </Link>
        )}

        {adminItems.length > 0 && (
          <div className="contents lg:mt-4 lg:block">
            <p className="hidden px-3 pb-2 text-xs font-bold uppercase tracking-wide text-gray-400 lg:block">
              Admin
            </p>
            <div className="contents lg:flex lg:flex-col lg:gap-2">
              {adminItems.map((item) => (
                <Link key={item.href} href={item.href} className={`${linkClass(item.href)} whitespace-nowrap`}>
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-gray-100 p-4">
        <button
          onClick={handleSignOut}
          className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-semibold text-gray-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
        >
          ออกจากระบบ
        </button>
      </div>
    </aside>
  );
}
