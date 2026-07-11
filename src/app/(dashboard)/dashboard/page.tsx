import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import LineConnectButton from '@/components/line/LineConnectButton';
import type { LeaveRequest } from '@/types';

const statusConfig = {
  pending:  { label: 'รอดำเนินการ', cls: 'bg-amber-100 text-amber-700',   dot: 'bg-amber-400' },
  approved: { label: 'อนุมัติแล้ว',  cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  rejected: { label: 'ถูกปฏิเสธ',   cls: 'bg-red-100 text-red-700',       dot: 'bg-red-400' },
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const year = new Date().getFullYear();

  const [{ data: requests }, { data: quotas }, { data: profile }] = await Promise.all([
    supabase
      .from('leave_requests')
      .select('*, leave_type:leave_types(name)')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('leave_quotas')
      .select('*, leave_type:leave_types(name)')
      .eq('user_id', user!.id)
      .eq('year', year),
    supabase
      .from('users')
      .select('full_name, line_user_id')
      .eq('id', user!.id)
      .single(),
  ]);

  const pendingCount = requests?.filter(r => r.status === 'pending').length ?? 0;

  return (
    <div className="space-y-6">

      {/* Welcome banner */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-6 text-white">
        <p className="text-blue-200 text-sm">สวัสดี</p>
        <h1 className="text-2xl font-bold mt-0.5">{profile?.full_name ?? 'ยินดีต้อนรับ'}</h1>
        <div className="flex items-center gap-3 mt-4 flex-wrap">
          {pendingCount > 0 ? (
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-3 py-1.5 text-sm">
              มีใบลา <span className="font-bold">{pendingCount}</span> รายการรออนุมัติ
            </div>
          ) : (
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-3 py-1.5 text-sm">
              ไม่มีใบลาค้างอยู่
            </div>
          )}
          <LineConnectButton connected={Boolean(profile?.line_user_id)} />
          <Link
            href="/leave/new"
            className="bg-white text-blue-700 font-semibold text-sm px-4 py-1.5 rounded-xl hover:bg-blue-50 transition-colors"
          >
            + ยื่นใบลาใหม่
          </Link>
        </div>
      </div>

      {/* Quota cards */}
      {quotas && quotas.length > 0 && (
        <section>
          <h2 className="text-base font-semibold text-gray-800 mb-3">สิทธิ์วันลาปี {year + 543}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quotas.map((q: any) => {
              const remaining = q.allowed_days - q.used_days;
              const pct = q.allowed_days > 0 ? Math.min(100, (q.used_days / q.allowed_days) * 100) : 0;
              const isLow = remaining <= 3 && remaining > 0;
              const isOut = remaining <= 0;
              return (
                <div key={q.id} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
                  <p className="text-xs text-gray-500 font-medium truncate">{q.leave_type?.name}</p>
                  <p className={`text-3xl font-bold mt-2 ${
                    isOut ? 'text-red-500' : isLow ? 'text-amber-500' : 'text-blue-700'
                  }`}>{remaining}</p>
                  <p className="text-xs text-gray-400 mt-0.5">จาก {q.allowed_days} วัน</p>
                  <div className="mt-3 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isOut ? 'bg-red-400' : isLow ? 'bg-amber-400' : 'bg-blue-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Leave history */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-gray-800">ประวัติการลา</h2>
          {requests && requests.length > 0 && (
            <span className="text-xs text-gray-400">{requests.length} รายการ</span>
          )}
        </div>

        {!requests?.length ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
            <div className="text-4xl mb-3">📋</div>
            <p className="text-gray-500 font-medium">ยังไม่มีประวัติการลา</p>
            <p className="text-gray-400 text-sm mt-1">กดยื่นใบลาเพื่อเริ่มต้น</p>
          </div>
        ) : (
          <div className="space-y-2">
            {requests.map((r: LeaveRequest & { leave_type?: { name: string } }) => {
              const s = statusConfig[r.status] ?? statusConfig.pending;
              return (
                <Link
                  key={r.id}
                  href={`/leave/${r.id}`}
                  className="flex items-center gap-4 bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:border-blue-200 hover:shadow-md transition-all group"
                >
                  <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${s.dot}`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 text-sm">{r.leave_type?.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {r.start_date === r.end_date ? r.start_date : `${r.start_date} – ${r.end_date}`}
                      {' · '}{r.total_days} วัน
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold whitespace-nowrap ${s.cls}`}>
                      {s.label}
                    </span>
                    <svg className="w-4 h-4 text-gray-300 group-hover:text-blue-400 transition-colors flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
