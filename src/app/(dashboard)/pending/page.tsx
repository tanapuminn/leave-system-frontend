import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';

const MONTHS_SHORT = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];

function formatThaiDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y + 543}`;
}

export default async function PendingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user!.id)
    .single();

  // admin always allowed; others must have menu.pending permission
  if (profile?.role !== 'admin') {
    const { data: perm } = await supabase
      .from('role_permissions')
      .select('enabled')
      .eq('role', profile?.role ?? '')
      .eq('permission', 'menu.pending')
      .single();
    if (!perm?.enabled) redirect('/dashboard');
  }

  const { data: requests } = await supabase
    .from('leave_requests')
    .select(`
      *,
      user:users!leave_requests_user_id_fkey(full_name, email),
      leave_type:leave_types(name)
    `)
    .eq('status', 'pending')
    .order('created_at', { ascending: true });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">ใบลารอการอนุมัติ</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {requests?.length ? `รอดำเนินการ ${requests.length} รายการ` : 'ไม่มีรายการ'}
          </p>
        </div>
        {requests && requests.length > 0 && (
          <div className="bg-amber-100 text-amber-700 font-bold text-lg w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0">
            {requests.length}
          </div>
        )}
      </div>

      {!requests?.length ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
          <div className="text-4xl mb-3">✅</div>
          <p className="text-gray-600 font-semibold">ไม่มีใบลารอดำเนินการ</p>
          <p className="text-gray-400 text-sm mt-1">ทุกรายการถูกดำเนินการแล้ว</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r: any) => (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">
                    {r.user?.full_name?.[0]}
                  </div>
                  <p className="font-semibold text-gray-900 text-sm">{r.user?.full_name}</p>
                  <span className="text-xs text-gray-400">{r.user?.email}</span>
                </div>

                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="bg-blue-50 text-blue-700 text-xs font-semibold px-2.5 py-1 rounded-lg">
                    {r.leave_type?.name}
                  </span>
                  <span className="bg-gray-50 text-gray-600 text-xs px-2.5 py-1 rounded-lg">
                    {formatThaiDate(r.start_date)}
                    {r.start_date !== r.end_date && ` – ${formatThaiDate(r.end_date)}`}
                  </span>
                  <span className="bg-gray-50 text-gray-600 text-xs px-2.5 py-1 rounded-lg">
                    {r.total_days} วัน
                  </span>
                  <span className="bg-amber-50 text-amber-600 text-xs px-2.5 py-1 rounded-lg">
                    ขั้นที่ {r.current_step}
                  </span>
                </div>
              </div>

              <div className="border-t border-gray-100 px-5 py-3 bg-gray-50 flex justify-end">
                <Link
                  href={`/approve/${r.id}`}
                  className="bg-blue-600 text-white text-sm font-semibold px-5 py-2 rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-1.5"
                >
                  ดำเนินการ
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
