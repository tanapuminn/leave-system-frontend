'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import DatePicker, { isoFromDate } from '@/components/ui/DatePicker';
import type { Holiday } from '@/types';

const MONTHS_SHORT = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
function formatThaiDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y + 543}`;
}

export default function HolidaysAdminPage() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [form, setForm]         = useState({ holiday_date: isoFromDate(new Date()), name: '' });
  const [loading, setLoading]   = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  useEffect(() => {
    api.holidays.list().then((data) => setHolidays(data as Holiday[]));
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const created = await api.holidays.create(form) as Holiday;
      setHolidays((prev) => [...prev, created].sort((a, b) => a.holiday_date.localeCompare(b.holiday_date)));
      setForm({ holiday_date: isoFromDate(new Date()), name: '' });
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    setDeleting(id);
    try {
      await api.holidays.delete(id);
      setHolidays((prev) => prev.filter((h) => h.id !== id));
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">วันหยุดราชการ</h1>
        <p className="text-sm text-gray-500 mt-0.5">วันเหล่านี้จะถูกข้ามในการคำนวณวันลา</p>
      </div>

      {/* Add form */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">เพิ่มวันหยุดใหม่</h2>
        <form onSubmit={handleAdd} className="flex gap-3 items-end">
          <div className="w-52 flex-shrink-0">
            <DatePicker
              label="วันที่"
              value={form.holiday_date}
              onChange={(v) => setForm({ ...form, holiday_date: v })}
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">ชื่อวันหยุด</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="เช่น วันสงกรานต์"
              className="w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-xl focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none text-sm transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors text-sm whitespace-nowrap flex-shrink-0"
          >
            {loading ? '...' : '+ เพิ่ม'}
          </button>
        </form>
      </div>

      {/* Holiday list */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">รายการวันหยุด</h2>
          {holidays.length > 0 && (
            <span className="text-xs text-gray-400">{holidays.length} วัน</span>
          )}
        </div>

        {!holidays.length ? (
          <div className="p-12 text-center">
            <div className="text-4xl mb-3">📅</div>
            <p className="text-gray-500 font-medium">ยังไม่มีวันหยุดที่กำหนด</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {holidays.map((h) => (
              <div key={h.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50/50 group">
                <div className="w-2 h-2 rounded-full bg-red-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 text-sm">{h.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{formatThaiDate(h.holiday_date)}</p>
                </div>
                <button
                  onClick={() => handleDelete(h.id)}
                  disabled={deleting === h.id}
                  className="opacity-0 group-hover:opacity-100 text-xs text-red-500 hover:text-red-700 font-medium disabled:opacity-50 transition-opacity px-2 py-1 rounded-lg hover:bg-red-50"
                >
                  {deleting === h.id ? '...' : 'ลบ'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
