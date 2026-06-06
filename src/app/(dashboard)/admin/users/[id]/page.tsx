'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { createClient } from '@/lib/supabase/client';
import type { UserRole } from '@/types';

interface LeaveType { id: number; name: string }
interface Quota     { leave_type_id: number; allowed_days: number; used_days: number }

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'teacher',            label: 'ครู' },
  { value: 'head_of_department', label: 'หัวหน้าหมวด' },
  { value: 'vice_director',      label: 'รองผู้อำนวยการ' },
  { value: 'director',           label: 'ผู้อำนวยการ' },
  { value: 'admin',              label: 'ผู้ดูแลระบบ' },
];

export default function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router  = useRouter();
  const year    = new Date().getFullYear();

  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [quotas, setQuotas]         = useState<Quota[]>([]);

  const [form, setForm] = useState({
    full_name:    '',
    role:         'teacher' as UserRole,
    line_user_id: '',
  });

  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError,   setInfoError]   = useState('');
  const [infoSuccess, setInfoSuccess] = useState(false);
  const [quotaSaving, setQuotaSaving] = useState<number | null>(null);

  useEffect(() => {
    const sb = createClient();

    sb.from('leave_types').select('*').order('id').then(({ data }) => { if (data) setLeaveTypes(data); });

    sb.from('users').select('*').eq('id', id).single().then(({ data }) => {
      if (data) {
        setForm({
          full_name:    data.full_name,
          role:         data.role,
          line_user_id: data.line_user_id ?? '',
        });
      }
    });

    api.users.getQuotas(id).then((data) => setQuotas(data as Quota[]));
  }, [id]);

  async function handleInfoSubmit(e: React.FormEvent) {
    e.preventDefault();
    setInfoError('');
    setInfoSuccess(false);
    setInfoLoading(true);
    try {
      await api.users.update(id, {
        full_name:    form.full_name,
        role:         form.role,
        line_user_id: form.line_user_id || null,
      });
      setInfoSuccess(true);
      setTimeout(() => setInfoSuccess(false), 2000);
    } catch (err: any) {
      setInfoError(err.message);
    } finally {
      setInfoLoading(false);
    }
  }

  async function saveQuota(leaveTypeId: number, allowedDays: number) {
    setQuotaSaving(leaveTypeId);
    try {
      await api.users.upsertQuota(id, { leave_type_id: leaveTypeId, year, allowed_days: allowedDays });
      setQuotas((prev) =>
        prev.some((q) => q.leave_type_id === leaveTypeId)
          ? prev.map((q) => q.leave_type_id === leaveTypeId ? { ...q, allowed_days: allowedDays } : q)
          : [...prev, { leave_type_id: leaveTypeId, allowed_days: allowedDays, used_days: 0 }],
      );
    } catch (err: any) {
      alert(`บันทึกไม่สำเร็จ: ${err.message}`);
    } finally {
      setQuotaSaving(null);
    }
  }

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => router.push('/admin/users')} className="text-gray-400 hover:text-gray-600">← กลับ</button>
        <h1 className="text-xl font-bold text-gray-900">แก้ไขข้อมูลผู้ใช้</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Info form */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold text-gray-800 mb-4">ข้อมูลและสิทธิ์</h2>
          <form onSubmit={handleInfoSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อ-นามสกุล</label>
              <input required value={form.full_name} onChange={(e) => set('full_name', e.target.value)} className="input" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">สิทธิ์การใช้งาน</label>
              <select value={form.role} onChange={(e) => set('role', e.target.value)} className="input">
                {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">LINE User ID</label>
              <input
                value={form.line_user_id}
                onChange={(e) => set('line_user_id', e.target.value)}
                className="input font-mono text-sm"
                placeholder="Uxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              />
              <p className="text-xs text-gray-400 mt-1">สำหรับรับแจ้งเตือนผ่าน LINE</p>
            </div>

            {infoError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{infoError}</div>
            )}
            {infoSuccess && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-sm">บันทึกสำเร็จ ✓</div>
            )}

            <button type="submit" disabled={infoLoading}
              className="w-full bg-gray-900 hover:bg-gray-800 disabled:bg-gray-400 text-white py-2 rounded-lg text-sm font-medium transition-colors">
              {infoLoading ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
            </button>
          </form>
        </div>

        {/* Quota panel */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold text-gray-800 mb-1">โควต้าวันลาปี {year}</h2>
          <p className="text-xs text-gray-400 mb-4">แก้ตัวเลข → กด Enter หรือคลิกออก = บันทึกอัตโนมัติ</p>
          <div className="space-y-3">
            {leaveTypes.map((lt) => {
              const q        = quotas.find((q) => q.leave_type_id === lt.id);
              const allowed  = q?.allowed_days ?? 0;
              const used     = q?.used_days ?? 0;
              const isSaving = quotaSaving === lt.id;
              return (
                <div key={lt.id} className="flex items-center gap-3 border rounded-lg px-3 py-2.5">
                  <span className="flex-1 text-sm font-medium text-gray-700">{lt.name}</span>
                  <span className="text-xs text-gray-400">ใช้ไป {used} วัน</span>
                  <input
                    type="number" min={0} max={365}
                    defaultValue={allowed}
                    key={`${lt.id}-${allowed}`}
                    onBlur={(e) => { const v = Number(e.target.value); if (v !== allowed) saveQuota(lt.id, v); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                    className="w-16 text-center border border-gray-300 rounded-md px-2 py-1.5 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-300"
                  />
                  <span className="text-xs text-gray-500 w-6">วัน</span>
                  {isSaving ? <span className="text-blue-500 text-xs w-4">⟳</span> : <span className="w-4" />}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
