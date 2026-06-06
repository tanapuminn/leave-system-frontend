'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { createClient } from '@/lib/supabase/client';
import type { LeaveRequest } from '@/types';

const MONTHS_SHORT = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
function formatThaiDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y + 543}`;
}

interface Props {
  params: Promise<{ requestId: string }>;
  searchParams: Promise<{ action?: string }>;
}

export default function ApprovePage({ params, searchParams }: Props) {
  const router = useRouter();
  const { requestId } = use(params);
  const { action }    = use(searchParams);

  const [request, setRequest]       = useState<LeaveRequest | null>(null);
  const [isApprover, setIsApprover] = useState<boolean | null>(null);
  const [done, setDone]             = useState(false);
  const [result, setResult]         = useState<'approved' | 'rejected' | null>(null);
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(false);

  useEffect(() => {
    async function init() {
      try {
        const data = await api.leaveRequests.get(requestId) as any;
        setRequest(data);
        if (data.status !== 'pending') { setIsApprover(false); return; }
        const sb = createClient();
        const { data: { session } } = await sb.auth.getSession();
        if (!session) { setIsApprover(false); return; }
        const { data: stepConfig } = await sb
          .from('user_approval_configs')
          .select('approver_id')
          .eq('user_id', data.user_id)
          .eq('approval_step', data.current_step)
          .single();
        setIsApprover(stepConfig?.approver_id === session.user.id);
      } catch (e: any) {
        setError(e.message);
        setIsApprover(false);
      }
    }
    init();
  }, [requestId]);

  useEffect(() => {
    if (request && isApprover === true && action && !done && !loading) {
      handleAction(action as 'approve' | 'reject');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, isApprover]);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => router.push('/pending'), 2000);
    return () => clearTimeout(timer);
  }, [done, router]);

  async function handleAction(act: 'approve' | 'reject') {
    setLoading(true);
    try {
      await api.leaveRequests.approve(requestId, act);
      setResult(act === 'approve' ? 'approved' : 'rejected');
      setDone(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 ${
          result === 'approved' ? 'bg-emerald-100' : 'bg-red-100'
        }`}>
          <span className="text-4xl">{result === 'approved' ? '✅' : '❌'}</span>
        </div>
        <h1 className={`text-2xl font-bold ${result === 'approved' ? 'text-emerald-700' : 'text-red-700'}`}>
          {result === 'approved' ? 'อนุมัติแล้ว' : 'ปฏิเสธแล้ว'}
        </h1>
        <p className="text-gray-500 mt-2">ส่งอีเมลแจ้งผู้เกี่ยวข้องเรียบร้อยแล้ว</p>
        <p className="text-gray-400 text-sm mt-4 flex items-center justify-center gap-1.5">
          <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          กำลังกลับไปหน้ารออนุมัติ...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-lg mx-auto py-16">
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          {error}
        </div>
      </div>
    );
  }

  if (!request || isApprover === null) {
    return (
      <div className="max-w-lg mx-auto space-y-4 animate-pulse py-8">
        <div className="h-7 w-40 bg-gray-200 rounded-lg" />
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-3 w-12 bg-gray-100 rounded" />
                <div className="h-4 w-24 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const alreadyProcessed = request.status !== 'pending';

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()}
          className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-xl font-bold text-gray-900">อนุมัติใบลา</h1>
      </div>

      <div className="space-y-4">
        {/* Info card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-500">รายละเอียดใบลา</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-400 text-xs mb-0.5">ผู้ลา</p>
              <p className="font-semibold text-gray-800">{(request as any).user?.full_name}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs mb-0.5">ประเภทการลา</p>
              <p className="font-semibold text-gray-800">{(request as any).leave_type?.name}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs mb-0.5">วันเริ่มลา</p>
              <p className="font-semibold text-gray-800">{formatThaiDate(request.start_date)}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs mb-0.5">วันสิ้นสุด</p>
              <p className="font-semibold text-gray-800">{formatThaiDate(request.end_date)}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs mb-0.5">จำนวนวัน</p>
              <p className="font-bold text-blue-700 text-lg">{request.total_days} <span className="text-sm font-normal text-gray-500">วัน</span></p>
            </div>
            <div>
              <p className="text-gray-400 text-xs mb-0.5">ขั้นตอน</p>
              <p className="font-semibold text-gray-800">ขั้นที่ {request.current_step}</p>
            </div>
          </div>

          {request.reason && (
            <div className="pt-3 border-t border-gray-100">
              <p className="text-gray-400 text-xs mb-1.5">เหตุผล</p>
              <p className="text-sm text-gray-700 bg-gray-50 rounded-xl p-3">{request.reason}</p>
            </div>
          )}
        </div>

        {alreadyProcessed && (
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-center text-gray-500 text-sm">
            ใบลานี้ดำเนินการแล้ว (สถานะ: {request.status})
          </div>
        )}

        {!alreadyProcessed && !isApprover && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-2xl text-sm flex items-center gap-2">
            <span>⚠️</span>
            คุณไม่ใช่ผู้อนุมัติที่กำหนดสำหรับขั้นตอนนี้
          </div>
        )}

        {!alreadyProcessed && isApprover && (
          <div className="flex gap-3">
            <button
              onClick={() => handleAction('reject')}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-semibold py-3.5 rounded-2xl transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              ปฏิเสธ
            </button>
            <button
              onClick={() => handleAction('approve')}
              disabled={loading}
              className="flex-[2] flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-semibold py-3.5 rounded-2xl transition-colors"
            >
              {loading ? (
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
              อนุมัติ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
