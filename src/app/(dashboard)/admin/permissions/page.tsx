'use client';

import { Fragment, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { api } from '@/lib/api';
import type { User, UserRole } from '@/types';

// Roles that are configurable (admin always has full access)
const CONFIGURABLE_ROLES: { value: UserRole; label: string; color: string }[] = [
  { value: 'teacher',            label: 'ครู',            color: 'bg-gray-100 text-gray-700' },
  { value: 'head_of_department', label: 'หัวหน้าหมวด',    color: 'bg-blue-100 text-blue-700' },
  { value: 'vice_director',      label: 'รองผู้อำนวยการ', color: 'bg-purple-100 text-purple-700' },
  { value: 'director',           label: 'ผู้อำนวยการ',    color: 'bg-indigo-100 text-indigo-700' },
];

interface PermissionDef {
  key: string;
  label: string;
  category: string;
  desc?: string;
}

const PERMISSION_DEFS: PermissionDef[] = [
  { key: 'menu.approval_history', label: 'ประวัติการอนุมัติ', category: 'เมนูหลัก', desc: 'เห็นเมนูและหน้าประวัติรายการที่เคยอนุมัติ/ปฏิเสธ' },
  { key: 'menu.pending',           label: 'เมนูรออนุมัติ',      category: 'เมนูหลัก',   desc: 'เห็นและเข้าหน้ารออนุมัติได้' },
  { key: 'menu.admin.users',       label: 'จัดการผู้ใช้',       category: 'เมนู Admin', desc: 'เห็นเมนูและแก้ไขข้อมูลผู้ใช้' },
  { key: 'menu.admin.approval',    label: 'ลำดับอนุมัติ',       category: 'เมนู Admin', desc: 'กำหนด approval chain' },
  { key: 'menu.admin.holidays',    label: 'วันหยุดราชการ',      category: 'เมนู Admin', desc: 'เพิ่ม/ลบวันหยุด' },
  { key: 'menu.admin.permissions', label: 'สิทธิ์ระบบ',         category: 'เมนู Admin', desc: 'แก้ไข permission นี้' },
];

const ROLE_MAP = Object.fromEntries(CONFIGURABLE_ROLES.map(r => [r.value, r]));
type PermMatrix = Record<string, Record<string, boolean>>; // role → permission → enabled

function Toggle({ enabled, onChange, saving }: { enabled: boolean; onChange: () => void; saving: boolean }) {
  return (
    <button
      type="button"
      onClick={onChange}
      disabled={saving}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
        enabled ? 'bg-blue-500' : 'bg-gray-200'
      }`}
    >
      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
        enabled ? 'translate-x-4' : 'translate-x-0.5'
      }`} />
    </button>
  );
}

// Group permission defs by category
const CATEGORIES = [...new Set(PERMISSION_DEFS.map(p => p.category))];

export default function PermissionsPage() {
  const supabase = createClient();

  const [matrix, setMatrix]   = useState<PermMatrix>({});
  const [saving, setSaving]   = useState<string | null>(null); // `${role}:${perm}`
  const [loaded, setLoaded]   = useState(false);

  const [users, setUsers]     = useState<User[]>([]);
  const [roleSaving, setRoleSaving] = useState<string | null>(null);
  const [roleSaved,  setRoleSaved]  = useState<string | null>(null);

  const ROLE_LABEL: Record<UserRole, string> = Object.fromEntries(
    [...CONFIGURABLE_ROLES, { value: 'admin' as UserRole, label: 'ผู้ดูแลระบบ', color: '' }].map(r => [r.value, r.label])
  ) as Record<UserRole, string>;

  const ROLE_COLOR: Record<UserRole, string> = {
    teacher:            'bg-gray-100 text-gray-700',
    head_of_department: 'bg-blue-100 text-blue-700',
    vice_director:      'bg-purple-100 text-purple-700',
    director:           'bg-indigo-100 text-indigo-700',
    admin:              'bg-orange-100 text-orange-700',
  };

  // Load role_permissions from DB
  useEffect(() => {
    supabase
      .from('role_permissions')
      .select('role, permission, enabled')
      .then(({ data }) => {
        const m: PermMatrix = {};
        // init all to false
        for (const role of CONFIGURABLE_ROLES) {
          m[role.value] = {};
          for (const perm of PERMISSION_DEFS) {
            m[role.value][perm.key] = false;
          }
        }
        // apply DB values
        for (const row of (data ?? [])) {
          if (m[row.role]) m[row.role][row.permission] = row.enabled;
        }
        setMatrix(m);
        setLoaded(true);
      });
  }, []);

  // Load users for role editor
  useEffect(() => {
    api.users.list().then((data) => setUsers(data as User[]));
  }, []);

  async function handleToggle(role: string, permission: string, newValue: boolean) {
    const key = `${role}:${permission}`;
    setSaving(key);
    try {
      const { error } = await supabase
        .from('role_permissions')
        .upsert({ role, permission, enabled: newValue }, { onConflict: 'role,permission' });
      if (error) throw error;
      setMatrix(prev => ({
        ...prev,
        [role]: { ...prev[role], [permission]: newValue },
      }));
    } catch (err: any) {
      alert(`บันทึกไม่สำเร็จ: ${err.message}`);
    } finally {
      setSaving(null);
    }
  }

  async function handleRoleChange(userId: string, newRole: UserRole) {
    setRoleSaving(userId);
    try {
      await api.users.update(userId, { role: newRole });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
      setRoleSaved(userId);
      setTimeout(() => setRoleSaved(null), 2000);
    } catch (err: any) {
      alert(`บันทึกไม่สำเร็จ: ${err.message}`);
    } finally {
      setRoleSaving(null);
    }
  }

  return (
    <div className="space-y-10">

      {/* ── Section 1: Permission toggles per role ── */}
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">สิทธิ์ระบบ</h1>
          <p className="text-sm text-gray-500 mt-0.5">กำหนดว่าแต่ละ Role เห็นเมนูอะไรได้บ้าง • เปลี่ยนแล้วบันทึกทันที</p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
          <span className="flex-shrink-0">⚠️</span>
          <span><strong>Admin</strong> มีสิทธิ์ทุกอย่างเสมอ ไม่สามารถเปลี่ยนได้ เพื่อป้องกัน lock-out</span>
        </div>

        {!loaded ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-400 animate-pulse">กำลังโหลด...</div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="px-5 py-3 text-left font-semibold text-gray-600 w-64">Permission</th>
                    {CONFIGURABLE_ROLES.map(r => (
                      <th key={r.value} className="px-4 py-3 text-center min-w-[120px]">
                        <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${r.color}`}>
                          {r.label}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {CATEGORIES.map(cat => (
                    <Fragment key={cat}>
                      <tr className="bg-gray-50/80">
                        <td colSpan={CONFIGURABLE_ROLES.length + 1} className="px-5 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                          {cat}
                        </td>
                      </tr>
                      {PERMISSION_DEFS.filter(p => p.category === cat).map(perm => (
                        <tr key={perm.key} className="border-t border-gray-50 hover:bg-gray-50/50">
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-gray-700 text-sm">{perm.label}</p>
                            {perm.desc && <p className="text-xs text-gray-400 mt-0.5">{perm.desc}</p>}
                          </td>
                          {CONFIGURABLE_ROLES.map(role => {
                            const enabled = matrix[role.value]?.[perm.key] ?? false;
                            const key = `${role.value}:${perm.key}`;
                            return (
                              <td key={role.value} className="px-4 py-3.5 text-center">
                                <div className="flex justify-center">
                                  <Toggle
                                    enabled={enabled}
                                    saving={saving === key}
                                    onChange={() => handleToggle(role.value, perm.key, !enabled)}
                                  />
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ── Section 2: User role editor ── */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">กำหนด Role ให้ผู้ใช้</h2>
          <p className="text-sm text-gray-500 mt-0.5">เปลี่ยน Role → บันทึกอัตโนมัติ</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-5 py-3 text-left font-semibold text-gray-600">ชื่อ</th>
                <th className="px-5 py-3 text-left font-semibold text-gray-600">อีเมล</th>
                <th className="px-5 py-3 text-left font-semibold text-gray-600">Role ปัจจุบัน</th>
                <th className="px-5 py-3 text-left font-semibold text-gray-600 w-52">เปลี่ยน Role</th>
                <th className="px-5 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-400 animate-pulse">กำลังโหลด...</td></tr>
              )}
              {users.map((u) => {
                const isSaving = roleSaving === u.id;
                const isSaved  = roleSaved  === u.id;
                return (
                  <tr key={u.id} className="hover:bg-gray-50/50">
                    <td className="px-5 py-3 font-medium text-gray-900">{u.full_name}</td>
                    <td className="px-5 py-3 text-gray-500 text-xs">{u.email}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${ROLE_COLOR[u.role]}`}>
                        {ROLE_LABEL[u.role] ?? u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={u.role}
                        disabled={isSaving}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                        className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 disabled:opacity-50 bg-white"
                      >
                        {[...CONFIGURABLE_ROLES, { value: 'admin' as UserRole, label: 'ผู้ดูแลระบบ' }].map(r => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3 text-center">
                      {isSaving && <span className="text-blue-500 text-sm animate-spin inline-block">⟳</span>}
                      {isSaved  && <span className="text-emerald-500 text-sm font-bold">✓</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
