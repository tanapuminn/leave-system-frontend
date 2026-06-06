'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { UserRole } from '@/types';

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'teacher',            label: 'ครู' },
  { value: 'head_of_department', label: 'หัวหน้าหมวด' },
  { value: 'vice_director',      label: 'รองผู้อำนวยการ' },
  { value: 'director',           label: 'ผู้อำนวยการ' },
  { value: 'admin',              label: 'ผู้ดูแลระบบ' },
];

export default function AddUserPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'teacher' as UserRole,
  });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.users.create(form);
      router.push('/admin/users');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-gray-400 hover:text-gray-600">← กลับ</button>
        <h1 className="text-xl font-bold text-gray-900">เพิ่มผู้ใช้งานใหม่</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อ-นามสกุล</label>
          <input required value={form.full_name} onChange={(e) => set('full_name', e.target.value)}
            className="input" placeholder="นาย ใจดี มีสุข" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">อีเมล</label>
          <input type="email" required value={form.email} onChange={(e) => set('email', e.target.value)}
            className="input" placeholder="teacher@school.ac.th" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">รหัสผ่านเริ่มต้น</label>
          <input type="password" required minLength={6} value={form.password}
            onChange={(e) => set('password', e.target.value)}
            className="input" placeholder="อย่างน้อย 6 ตัวอักษร" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">สิทธิ์</label>
          <select value={form.role} onChange={(e) => set('role', e.target.value)} className="input">
            {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
        )}

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={() => router.back()}
            className="flex-1 border border-gray-300 rounded-lg py-2 text-gray-700 hover:bg-gray-50 text-sm">
            ยกเลิก
          </button>
          <button type="submit" disabled={loading}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-lg py-2 text-sm font-medium">
            {loading ? 'กำลังสร้าง...' : 'สร้างบัญชี'}
          </button>
        </div>
      </form>
    </div>
  );
}
