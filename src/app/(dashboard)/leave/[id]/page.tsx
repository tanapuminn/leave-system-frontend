import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';

const statusConfig = {
  pending:  { label: 'รอดำเนินการ', cls: 'bg-amber-100 text-amber-700',     icon: '⏳' },
  approved: { label: 'อนุมัติแล้ว',  cls: 'bg-emerald-100 text-emerald-700', icon: '✅' },
  rejected: { label: 'ถูกปฏิเสธ',   cls: 'bg-red-100 text-red-700',         icon: '❌' },
};

const MONTHS_SHORT = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];

function formatThaiDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y + 543}`;
}

export default async function LeaveDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: request }, { data: { user: me } }] = await Promise.all([
    supabase
      .from('leave_requests')
      .select(`
        *,
        user:users!leave_requests_user_id_fkey(id, full_name, email),
        leave_type:leave_types(name),
        approver:users!leave_requests_approver_id_fkey(full_name)
      `)
      .eq('id', id)
      .single(),
    supabase.auth.getUser(),
  ]);

  if (!request) notFound();

  const { data: chain } = await supabase
    .from('user_approval_configs')
    .select(`approval_step, approver_id, approver:users!approver_id(id, full_name, email)`)
    .eq('user_id', request.user_id)
    .order('approval_step');

  const s = statusConfig[request.status as keyof typeof statusConfig];

  return (
    <div className="max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard" className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <h1 className="text-xl font-bold text-gray-900">รายละเอียดใบลา</h1>
      </div>

      <div className="space-y-4">
        {/* Status banner */}
        <div className={`rounded-2xl px-5 py-4 border ${s.cls.replace('bg-', 'bg-').replace('text-', 'border-').split(' ')[0]} ${s.cls}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">{s.icon}</span>
              <span className="font-semibold">{s.label}</span>
            </div>
            {request.status === 'pending' && (
              <span className="text-xs bg-white/60 px-2 py-1 rounded-lg font-medium">
                ขั้นตอนที่ {request.current_step}
              </span>
            )}
          </div>
        </div>

        {/* Leave info */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-500 mb-4">ข้อมูลการลา</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-400 text-xs mb-0.5">ผู้ลา</p>
              <p className="font-semibold text-gray-800">{request.user?.full_name}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs mb-0.5">ประเภทการลา</p>
              <p className="font-semibold text-gray-800">{request.leave_type?.name}</p>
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
              <p className="text-gray-400 text-xs mb-0.5">จำนวนวันลา</p>
              <p className="font-bold text-blue-700 text-lg">{request.total_days} <span className="text-sm font-normal text-gray-500">วัน</span></p>
            </div>
            <div>
              <p className="text-gray-400 text-xs mb-0.5">วันที่ยื่น</p>
              <p className="font-semibold text-gray-800">
                {new Date(request.created_at).toLocaleDateString('th-TH')}
              </p>
            </div>
          </div>

          {request.reason && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-gray-400 text-xs mb-1.5">เหตุผล</p>
              <p className="text-sm text-gray-700 bg-gray-50 rounded-xl p-3">{request.reason}</p>
            </div>
          )}

          {request.approver && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-gray-400 text-xs mb-1">ดำเนินการล่าสุดโดย</p>
              <p className="text-sm font-semibold text-gray-700">{request.approver.full_name}</p>
            </div>
          )}
        </div>

        {/* Approval chain */}
        {chain && chain.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-500 mb-4">ลำดับการอนุมัติ</h2>
            <div className="space-y-3">
              {chain.map((step: any, idx: number) => {
                const stepNum = step.approval_step;
                const approver = step.approver;
                const isRejectedHere = request.status === 'rejected' && stepNum === request.current_step;
                let stepStatus: 'done' | 'current' | 'waiting';
                if (request.status === 'approved') stepStatus = 'done';
                else if (stepNum < request.current_step) stepStatus = 'done';
                else if (stepNum === request.current_step && request.status === 'pending') stepStatus = 'current';
                else stepStatus = 'waiting';

                return (
                  <div key={stepNum} className="flex items-center gap-3">
                    {/* Connector line */}
                    <div className="flex flex-col items-center gap-0">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                        isRejectedHere
                          ? 'bg-red-500 text-white'
                          : stepStatus === 'done'
                          ? 'bg-emerald-500 text-white'
                          : stepStatus === 'current'
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-100 text-gray-400'
                      }`}>
                        {isRejectedHere ? '✗' : stepStatus === 'done' ? '✓' : stepNum}
                      </div>
                      {idx < chain.length - 1 && (
                        <div className={`w-px h-3 mt-0.5 ${stepStatus === 'done' ? 'bg-emerald-200' : 'bg-gray-200'}`} />
                      )}
                    </div>

                    <div className="flex-1 flex items-center justify-between">
                      <div>
                        <p className={`text-sm font-semibold ${
                          stepStatus === 'waiting' && !isRejectedHere ? 'text-gray-400' : 'text-gray-800'
                        }`}>{approver?.full_name}</p>
                        <p className="text-xs text-gray-400">{approver?.email}</p>
                      </div>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold whitespace-nowrap ${
                        isRejectedHere
                          ? 'bg-red-100 text-red-700'
                          : stepStatus === 'done'
                          ? 'bg-emerald-100 text-emerald-700'
                          : stepStatus === 'current'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-100 text-gray-400'
                      }`}>
                        {isRejectedHere ? 'ปฏิเสธ' : stepStatus === 'done' ? 'ผ่านแล้ว' : stepStatus === 'current' ? 'รออนุมัติ' : 'ยังไม่ถึงขั้น'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Action button for current approver */}
        {request.status === 'pending' && (() => {
          const currentStep = chain?.find((s: any) => s.approval_step === request.current_step);
          const approverData = currentStep?.approver as any;
          if (approverData?.id !== me?.id) return null;
          return (
            <Link
              href={`/approve/${request.id}`}
              className="flex items-center justify-center gap-2 w-full bg-blue-600 text-white py-3.5 rounded-2xl hover:bg-blue-700 transition-colors font-semibold shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              ดำเนินการอนุมัติ / ปฏิเสธ
            </Link>
          );
        })()}
      </div>
    </div>
  );
}
