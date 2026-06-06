'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { createClient } from '@/lib/supabase/client';
import type { LeaveType, LeaveQuota } from '@/types';
import DatePicker, { isoFromDate } from '@/components/ui/DatePicker';

type PeriodType = 'full' | 'half_morning' | 'half_afternoon';

const PERIOD_OPTIONS: { value: PeriodType; label: string; desc: string }[] = [
  { value: 'full',           label: 'เต็มวัน',   desc: 'ลาทั้งวัน' },
  { value: 'half_morning',   label: 'ครึ่งเช้า',  desc: 'ช่วงเช้า' },
  { value: 'half_afternoon', label: 'ครึ่งบ่าย', desc: 'ช่วงบ่าย' },
];

function countWorkingDays(start: string, end: string, holidays: Set<string>): number {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  const s = new Date(sy, sm - 1, sd);
  const e = new Date(ey, em - 1, ed);
  let count = 0;
  const cur = new Date(s);
  while (cur <= e) {
    const dw = cur.getDay();
    const iso = isoFromDate(cur);
    if (dw !== 0 && dw !== 6 && !holidays.has(iso)) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

export default function NewLeaveRequestPage() {
  const router = useRouter();
  const today = isoFromDate(new Date());

  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [quotas, setQuotas]         = useState<LeaveQuota[]>([]);
  const [holidays, setHolidays]     = useState<Set<string>>(new Set());

  const [leaveTypeId, setLeaveTypeId] = useState<string>('');
  const [periodType, setPeriodType]   = useState<PeriodType>('full');
  const [startDate, setStartDate]     = useState(today);
  const [endDate, setEndDate]         = useState(today);
  const [reason, setReason]           = useState('');

  const [previewDays, setPreviewDays] = useState<number>(0);
  const [error, setError]             = useState('');
  const [loading, setLoading]         = useState(false);

  useEffect(() => {
    const sb = createClient();
    const year = new Date().getFullYear();

    sb.from('leave_types').select('*').order('id').then(({ data }) => {
      if (data?.length) { setLeaveTypes(data); setLeaveTypeId(String(data[0].id)); }
    });

    sb.from('holidays')
      .select('holiday_date')
      .gte('holiday_date', `${year}-01-01`)
      .lte('holiday_date', `${year}-12-31`)
      .then(({ data }) => setHolidays(new Set((data ?? []).map((h: any) => h.holiday_date))));

    sb.auth.getSession().then(({ data: s }) => {
      if (!s.session) return;
      sb.from('leave_quotas')
        .select('*, leave_type:leave_types(name)')
        .eq('user_id', s.session.user.id)
        .eq('year', year)
        .then(({ data }) => { if (data) setQuotas(data as LeaveQuota[]); });
    });
  }, []);

  useEffect(() => {
    if (!startDate || !endDate) { setPreviewDays(0); return; }
    if (periodType !== 'full') {
      const [y, m, d] = startDate.split('-').map(Number);
      const dw = new Date(y, m - 1, d).getDay();
      const isWorkDay = dw !== 0 && dw !== 6 && !holidays.has(startDate);
      setPreviewDays(isWorkDay ? 0.5 : 0);
      return;
    }
    setPreviewDays(countWorkingDays(startDate, endDate, holidays));
  }, [startDate, endDate, periodType, holidays]);

  const handlePeriodChange = useCallback((p: PeriodType) => {
    setPeriodType(p);
    if (p !== 'full') setEndDate(startDate);
  }, [startDate]);

  const handleStartChange = useCallback((val: string) => {
    setStartDate(val);
    if (periodType !== 'full') setEndDate(val);
    else if (val > endDate) setEndDate(val);
  }, [periodType, endDate]);

  const selectedQuota = quotas.find((q) => q.leave_type_id === Number(leaveTypeId));
  const remaining     = selectedQuota ? selectedQuota.allowed_days - selectedQuota.used_days : null;
  const overQuota     = remaining !== null && previewDays > remaining;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (overQuota) { setError('สิทธิ์วันลาไม่เพียงพอ'); return; }
    setLoading(true);
    try {
      await api.leaveRequests.create({
        leave_type_id: Number(leaveTypeId),
        start_date: startDate,
        end_date: endDate,
        period_type: periodType,
        reason: reason || undefined,
      });
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">ยื่นใบลา</h1>
        <p className="text-sm text-gray-500 mt-1">กรอกข้อมูลการลาและส่งคำขออนุมัติ</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Leave type */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">ประเภทการลา</h2>
          <div className="grid grid-cols-1 gap-2">
            {leaveTypes.map((t) => {
              const q = quotas.find((q) => q.leave_type_id === t.id);
              const rem = q ? q.allowed_days - q.used_days : null;
              const sel = leaveTypeId === String(t.id);
              const isLow = rem !== null && rem <= 3 && rem > 0;
              const isOut = rem !== null && rem <= 0;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeaveTypeId(String(t.id))}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border-2 transition-all text-left ${
                    sel ? 'border-blue-500 bg-blue-50' : 'border-gray-100 bg-gray-50 hover:border-gray-200 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${sel ? 'bg-blue-500' : 'bg-gray-300'}`} />
                    <span className={`font-medium text-sm ${sel ? 'text-blue-700' : 'text-gray-700'}`}>{t.name}</span>
                  </div>
                  {rem !== null ? (
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                      isOut ? 'bg-red-100 text-red-700' : isLow ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      เหลือ {rem} วัน
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">ไม่จำกัด</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Period type */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">ช่วงการลา</h2>
          <div className="grid grid-cols-3 gap-2">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handlePeriodChange(opt.value)}
                className={`py-3 px-2 rounded-xl border-2 text-center transition-all ${
                  periodType === opt.value
                    ? 'border-blue-500 bg-blue-500 text-white'
                    : 'border-gray-100 bg-gray-50 text-gray-600 hover:border-gray-200'
                }`}
              >
                <div className="font-semibold text-sm">{opt.label}</div>
                <div className={`text-xs mt-0.5 ${periodType === opt.value ? 'text-blue-100' : 'text-gray-400'}`}>
                  {opt.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Dates */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">
            {periodType === 'full' ? 'วันที่ลา' : 'วันที่ลา (ครึ่งวัน)'}
          </h2>
          <div className={`grid gap-4 ${periodType === 'full' ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <DatePicker
              label={periodType === 'full' ? 'วันเริ่มลา' : 'วันที่ลา'}
              value={startDate}
              onChange={handleStartChange}
              disabledDates={holidays}
              required
            />
            {periodType === 'full' && (
              <DatePicker
                label="วันสิ้นสุด"
                value={endDate}
                onChange={setEndDate}
                disabledDates={holidays}
                minDate={startDate}
                required
              />
            )}
          </div>

          {previewDays > 0 && (
            <div className={`mt-4 flex items-center justify-between px-4 py-3 rounded-xl border ${
              overQuota ? 'bg-red-50 border-red-200' : 'bg-blue-50 border-blue-200'
            }`}>
              <div>
                <p className={`text-sm font-medium ${overQuota ? 'text-red-700' : 'text-blue-700'}`}>
                  จำนวนวันลา
                </p>
                {overQuota && remaining !== null && (
                  <p className="text-xs text-red-500 mt-0.5">เกินสิทธิ์ เหลือ {remaining} วัน</p>
                )}
              </div>
              <span className={`text-2xl font-bold ${overQuota ? 'text-red-600' : 'text-blue-700'}`}>
                {previewDays} <span className="text-sm font-normal">วัน</span>
              </span>
            </div>
          )}
        </div>

        {/* Reason */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">เหตุผลการลา</h2>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none resize-none text-sm text-gray-700 placeholder-gray-400 transition-colors"
            placeholder="ระบุเหตุผล (ถ้ามี)"
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            {error}
          </div>
        )}

        <div className="flex gap-3 pb-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl text-gray-700 font-medium hover:bg-gray-50 transition-colors"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={loading || overQuota || previewDays === 0}
            className="flex-[2] bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold py-3 px-6 rounded-xl transition-colors"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                กำลังส่ง...
              </span>
            ) : 'ส่งใบลา'}
          </button>
        </div>
      </form>
    </div>
  );
}
