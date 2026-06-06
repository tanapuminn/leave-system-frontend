'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { User, UserRole } from '@/types';

const ROLE_LABEL: Record<UserRole, string> = {
  teacher:            'ครู',
  head_of_department: 'หัวหน้าหมวด',
  vice_director:      'รองผู้อำนวยการ',
  director:           'ผู้อำนวยการ',
  admin:              'ผู้ดูแลระบบ',
};

const ROLE_COLOR: Record<UserRole, string> = {
  teacher:            'bg-gray-100 text-gray-700',
  head_of_department: 'bg-blue-100 text-blue-700',
  vice_director:      'bg-purple-100 text-purple-700',
  director:           'bg-indigo-100 text-indigo-700',
  admin:              'bg-orange-100 text-orange-700',
};

export default function UsersAdminPage() {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    api.users.list().then((data) => setUsers(data as User[]));
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">จัดการผู้ใช้งาน</h1>
        <Link href="/admin/users/new"
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg transition-colors">
          + เพิ่มผู้ใช้
        </Link>
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">ชื่อ</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">อีเมล</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">สิทธิ์</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">LINE</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">ยังไม่มีผู้ใช้</td></tr>
            )}
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{u.full_name}</td>
                <td className="px-4 py-3 text-gray-500">{u.email}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${ROLE_COLOR[u.role]}`}>
                    {ROLE_LABEL[u.role]}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {u.line_user_id
                    ? <span className="text-green-600 text-xs">✓ เชื่อมแล้ว</span>
                    : <span className="text-gray-300 text-xs">-</span>}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/users/${u.id}`}
                    className="text-blue-600 hover:text-blue-800 text-xs font-medium">
                    แก้ไข
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
