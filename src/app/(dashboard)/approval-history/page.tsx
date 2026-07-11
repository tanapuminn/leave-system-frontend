import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';

const MONTHS_SHORT = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];

function formatThaiDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y + 543}`;
}

function formatThaiDateTime(iso: string): string {
  const dt = new Date(iso);
  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Bangkok',
  }).format(dt);
}

const actionConfig = {
  approve: { label: 'อนุมัติ', cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  reject:  { label: 'ปฏิเสธ', cls: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
};

export default async function ApprovalHistoryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user!.id)
    .single();

  if (profile?.role !== 'admin') {
    const { data: perm } = await supabase
      .from('role_permissions')
      .select('enabled')
      .eq('role', profile?.role ?? '')
      .eq('permission', 'menu.approval_history')
      .single();

    if (!perm?.enabled) redirect('/dashboard');
  }

  const { data: actions } = await supabase
    .from('approval_actions')
    .select(`
      id,
      approval_step,
      action,
      created_at,
      leave_request:leave_requests(
        id,
        start_date,
        end_date,
        total_days,
        status,
        reason,
        user:users!leave_requests_user_id_fkey(full_name, email),
        leave_type:leave_types(name)
      )
    `)
    .eq('approver_id', user!.id)
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">ประวัติการอนุมัติ</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {actions?.length ? `ทั้งหมด ${actions.length} รายการ` : 'ยังไม่มีประวัติการอนุมัติ'}
          </p>
        </div>
        <Link
          href="/pending"
          className="bg-white border border-gray-200 text-gray-700 text-sm font-semibold px-4 py-2 rounded-xl hover:bg-gray-50 transition-colors"
        >
          รออนุมัติ
        </Link>
      </div>

      {!actions?.length ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
          <div className="text-4xl mb-3">✓</div>
          <p className="text-gray-600 font-semibold">ยังไม่มีรายการที่คุณเคยอนุมัติหรือปฏิเสธ</p>
          <p className="text-gray-400 text-sm mt-1">เมื่อดำเนินการอนุมัติแล้ว รายการจะแสดงที่หน้านี้</p>
        </div>
      ) : (
        <div className="space-y-3">
          {actions.map((a: any) => {
            const request = a.leave_request;
            const action = actionConfig[a.action as 'approve' | 'reject'] ?? actionConfig.approve;

            return (
              <Link
                key={a.id}
                href={request?.id ? `/leave/${request.id}` : '/approval-history'}
                className="block bg-white rounded-2xl border border-gray-100 shadow-sm hover:border-blue-200 hover:shadow-md transition-all overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`w-2.5 h-2.5 rounded-full mt-2 flex-shrink-0 ${action.dot}`} />
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 text-sm truncate">
                          {request?.user?.full_name ?? 'ไม่พบข้อมูลผู้ลา'}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5 truncate">
                          {request?.user?.email}
                        </p>
                      </div>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold whitespace-nowrap ${action.cls}`}>
                      {action.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-4">
                    <span className="bg-blue-50 text-blue-700 text-xs font-semibold px-2.5 py-1 rounded-lg">
                      {request?.leave_type?.name ?? '-'}
                    </span>
                    {request && (
                      <span className="bg-gray-50 text-gray-600 text-xs px-2.5 py-1 rounded-lg">
                        {formatThaiDate(request.start_date)}
                        {request.start_date !== request.end_date && ` - ${formatThaiDate(request.end_date)}`}
                      </span>
                    )}
                    <span className="bg-gray-50 text-gray-600 text-xs px-2.5 py-1 rounded-lg">
                      {request?.total_days ?? '-'} วัน
                    </span>
                    <span className="bg-amber-50 text-amber-600 text-xs px-2.5 py-1 rounded-lg">
                      ขั้นที่ {a.approval_step}
                    </span>
                  </div>
                </div>

                <div className="border-t border-gray-100 px-5 py-3 bg-gray-50 flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-400">
                    ดำเนินการเมื่อ {formatThaiDateTime(a.created_at)}
                  </span>
                  <span className="text-xs text-gray-400">
                    สถานะใบลา: {request?.status ?? '-'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
