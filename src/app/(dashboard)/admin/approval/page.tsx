'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { createClient } from '@/lib/supabase/client';

interface UserOption   { id: string; full_name: string; email: string; role: string }
interface ApproverStep { approver_id: string; full_name: string; email: string; role: string }

const APPROVER_ROLES = ['head_of_department', 'vice_director', 'director', 'admin'];

const ROLE_LABEL: Record<string, string> = {
  head_of_department: 'หัวหน้าหมวด',
  vice_director:      'รองผู้อำนวยการ',
  director:           'ผู้อำนวยการ',
  admin:              'ผู้ดูแลระบบ',
};

const ROLE_COLOR: Record<string, string> = {
  head_of_department: 'bg-blue-100 text-blue-700',
  vice_director:      'bg-purple-100 text-purple-700',
  director:           'bg-indigo-100 text-indigo-700',
  admin:              'bg-orange-100 text-orange-700',
};

export default function ApprovalConfigPage() {
  const [users, setUsers]               = useState<UserOption[]>([]);
  const [approverOptions, setApprovers] = useState<UserOption[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);
  const [chain, setChain]               = useState<ApproverStep[]>([]);
  const [search, setSearch]             = useState('');
  const [saving, setSaving]             = useState(false);
  const [saved, setSaved]               = useState(false);
  const [loading, setLoading]           = useState(false);

  useEffect(() => {
    createClient().from('users').select('id, full_name, email, role').order('full_name').then(({ data }) => {
      if (!data) return;
      setUsers(data);
      setApprovers(data.filter((u: UserOption) => APPROVER_ROLES.includes(u.role)));
    });
  }, []);

  const loadChain = useCallback(async (userId: string) => {
    setLoading(true);
    try {
      const data = await api.approvalConfigs.getByUser(userId) as any[];
      setChain(data.map((d) => ({
        approver_id: d.approver_id,
        full_name:   d.approver?.full_name ?? '',
        email:       d.approver?.email ?? '',
        role:        d.approver?.role ?? '',
      })));
    } finally { setLoading(false); }
  }, []);

  function selectUser(u: UserOption) { setSelectedUser(u); setSaved(false); loadChain(u.id); }
  function addApprover(a: UserOption) {
    if (chain.some((s) => s.approver_id === a.id)) return;
    setChain((prev) => [...prev, { approver_id: a.id, full_name: a.full_name, email: a.email, role: a.role }]);
    setSaved(false);
  }
  function removeStep(idx: number) { setChain((prev) => prev.filter((_, i) => i !== idx)); setSaved(false); }
  function moveUp(idx: number) {
    if (idx === 0) return;
    setChain((prev) => { const n = [...prev]; [n[idx-1], n[idx]] = [n[idx], n[idx-1]]; return n; });
    setSaved(false);
  }
  function moveDown(idx: number) {
    setChain((prev) => {
      if (idx >= prev.length - 1) return prev;
      const n = [...prev]; [n[idx], n[idx+1]] = [n[idx+1], n[idx]]; return n;
    });
    setSaved(false);
  }

  async function saveChain() {
    if (!selectedUser) return;
    setSaving(true);
    try {
      await api.approvalConfigs.saveChain(selectedUser.id, chain.map((s) => s.approver_id));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err: any) {
      alert(`บันทึกไม่สำเร็จ: ${err.message}`);
    } finally { setSaving(false); }
  }

  const filtered = users.filter((u) =>
    u.full_name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()),
  );
  const availableApprovers = approverOptions.filter(
    (a) => !chain.some((s) => s.approver_id === a.id) && a.id !== selectedUser?.id,
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">ตั้งค่าลำดับการอนุมัติ</h1>
        <p className="text-sm text-gray-500 mt-0.5">เลือกผู้ใช้แล้วกำหนดลำดับผู้อนุมัติ</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

        {/* User list */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-gray-100">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อหรืออีเมล..."
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-colors"
            />
          </div>
          <div className="overflow-y-auto flex-1" style={{ maxHeight: '520px' }}>
            {filtered.map((u) => (
              <button
                key={u.id}
                onClick={() => selectUser(u)}
                className={`w-full text-left px-4 py-3 border-b border-gray-50 hover:bg-blue-50 transition-colors ${
                  selectedUser?.id === u.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-bold text-xs flex-shrink-0">
                    {u.full_name[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-gray-900 truncate">{u.full_name}</p>
                    <p className="text-xs text-gray-400 truncate">{u.email}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Approval chain editor */}
        <div className="md:col-span-2 space-y-4">
          {!selectedUser ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
              <div className="text-4xl mb-3">👆</div>
              <p className="text-gray-500 font-medium">เลือกผู้ใช้จากด้านซ้าย</p>
              <p className="text-gray-400 text-sm mt-1">เพื่อตั้งค่าลำดับการอนุมัติ</p>
            </div>
          ) : (
            <>
              {/* Selected user + save */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm">
                    {selectedUser.full_name[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{selectedUser.full_name}</p>
                    <p className="text-xs text-gray-400">{selectedUser.email}</p>
                  </div>
                </div>
                <button
                  onClick={saveChain}
                  disabled={saving}
                  className={`px-5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    saved
                      ? 'bg-emerald-500 text-white'
                      : 'bg-gray-900 hover:bg-gray-700 disabled:bg-gray-400 text-white'
                  }`}
                >
                  {saving ? 'กำลังบันทึก...' : saved ? '✓ บันทึกแล้ว' : 'บันทึก'}
                </button>
              </div>

              {/* Chain */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
                <h3 className="text-sm font-semibold text-gray-700">ลำดับการอนุมัติ</h3>

                {loading && (
                  <div className="py-6 text-center text-gray-400 text-sm animate-pulse">กำลังโหลด...</div>
                )}

                {!loading && chain.length === 0 && (
                  <div className="text-center py-6 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl">
                    ยังไม่มีลำดับ — ใบลาจะถูกอนุมัติอัตโนมัติ
                  </div>
                )}

                {chain.map((step, idx) => (
                  <div key={step.approver_id} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex-1 bg-gray-50 rounded-xl px-3.5 py-2.5">
                      <p className="text-sm font-semibold text-gray-800">{step.full_name}</p>
                      <p className="text-xs text-gray-400">{step.email}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium mt-1 inline-block ${ROLE_COLOR[step.role] ?? 'bg-gray-100 text-gray-600'}`}>
                        {ROLE_LABEL[step.role] ?? step.role}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <button onClick={() => moveUp(idx)} disabled={idx === 0}
                        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 disabled:opacity-20 transition-colors">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <button onClick={() => moveDown(idx)} disabled={idx === chain.length - 1}
                        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 disabled:opacity-20 transition-colors">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                    <button onClick={() => removeStep(idx)}
                      className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-500 transition-colors text-lg leading-none">
                      ×
                    </button>
                  </div>
                ))}

                {chain.length > 0 && (
                  <div className="flex items-center gap-3 pt-1 opacity-50">
                    <div className="w-7 h-7 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center justify-center">✓</div>
                    <span className="text-xs text-gray-500">อนุมัติสำเร็จ</span>
                  </div>
                )}
              </div>

              {/* Add approver */}
              {availableApprovers.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">เพิ่มผู้อนุมัติ</h3>
                  <div className="space-y-2">
                    {availableApprovers.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => addApprover(a)}
                        className="w-full flex items-center justify-between px-4 py-3 border-2 border-gray-100 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-colors text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-bold text-xs flex-shrink-0">
                            {a.full_name[0]}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800">{a.full_name}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium mt-0.5 inline-block ${ROLE_COLOR[a.role] ?? 'bg-gray-100 text-gray-600'}`}>
                              {ROLE_LABEL[a.role] ?? a.role}
                            </span>
                          </div>
                        </div>
                        <span className="text-blue-600 text-sm font-semibold">+ เพิ่ม</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
