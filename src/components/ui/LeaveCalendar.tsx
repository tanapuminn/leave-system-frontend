'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { LeaveRequest } from '@/types';

type CalendarLeave = Omit<LeaveRequest, 'id'> & {
  user?: { full_name: string; email: string };
  leave_type?: { name: string };
};

const statusConfig = {
  pending: { label: 'รออนุมัติ', cls: 'border-amber-200 bg-amber-50 text-amber-800', dot: 'bg-amber-400' },
  approved: { label: 'อนุมัติ', cls: 'border-emerald-200 bg-emerald-50 text-emerald-800', dot: 'bg-emerald-500' },
  rejected: { label: 'ปฏิเสธ', cls: 'border-red-200 bg-red-50 text-red-700', dot: 'bg-red-400' },
};

const weekdays = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function fromDateKey(value: string) {
  return new Date(`${value}T00:00:00`);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function getCalendarDays(monthDate: Date) {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const gridStart = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
}

function getRange(monthDate: Date) {
  const days = getCalendarDays(monthDate);
  return { start: toDateKey(days[0]), end: toDateKey(days[days.length - 1]) };
}

function isSameDay(left: Date, right: Date) {
  return toDateKey(left) === toDateKey(right);
}

function isEventOnDay(event: CalendarLeave, dayKey: string) {
  return event.start_date <= dayKey && event.end_date >= dayKey;
}

function periodLabel(period?: CalendarLeave['period_type']) {
  if (period === 'half_morning') return 'ครึ่งเช้า';
  if (period === 'half_afternoon') return 'ครึ่งบ่าย';
  return null;
}

function formatMonth(date: Date) {
  return new Intl.DateTimeFormat('th-TH', { month: 'long', year: 'numeric' }).format(date);
}

export default function LeaveCalendar() {
  const [monthDate, setMonthDate] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [requests, setRequests] = useState<CalendarLeave[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const { start, end } = getRange(monthDate);

    setLoading(true);
    setError('');

    api.leaveRequests
      .calendar(start, end)
      .then((data) => {
        if (active) setRequests(data as CalendarLeave[]);
      })
      .catch((err: Error) => {
        if (active) setError(err.message || 'โหลดข้อมูลปฏิทินไม่สำเร็จ');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [monthDate]);

  const days = getCalendarDays(monthDate);
  const today = new Date();
  const visibleEvents = requests.filter((r) => r.status !== 'rejected');

  return (
    <section className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">ปฏิทินการลา</p>
          <h2 className="mt-1 text-xl font-bold text-gray-900">{formatMonth(monthDate)}</h2>
          <p className="mt-1 text-sm text-gray-500">ดูรายชื่อและประเภทการลาของทุกคนในแต่ละวัน</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMonthDate(addMonths(monthDate, -1))}
            className="h-10 w-10 rounded-lg border border-gray-200 text-gray-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            aria-label="เดือนก่อนหน้า"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => setMonthDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
            className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-semibold text-gray-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            วันนี้
          </button>
          <button
            type="button"
            onClick={() => setMonthDate(addMonths(monthDate, 1))}
            className="h-10 w-10 rounded-lg border border-gray-200 text-gray-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            aria-label="เดือนถัดไป"
          >
            ›
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50">
        {weekdays.map((day) => (
          <div key={day} className="px-2 py-3 text-center text-xs font-bold text-gray-500">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dayKey = toDateKey(day);
          const dayEvents = visibleEvents.filter((event) => isEventOnDay(event, dayKey));
          const inMonth = day.getMonth() === monthDate.getMonth();
          const shownEvents = dayEvents.slice(0, 3);

          return (
            <div
              key={dayKey}
              className={`min-h-32 border-b border-r border-gray-100 p-2 last:border-r-0 ${
                inMonth ? 'bg-white' : 'bg-gray-50/70'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                    isSameDay(day, today)
                      ? 'bg-blue-600 text-white'
                      : inMonth
                        ? 'text-gray-700'
                        : 'text-gray-300'
                  }`}
                >
                  {day.getDate()}
                </span>
                {dayEvents.length > 0 && (
                  <span className="text-[11px] font-semibold text-gray-400">{dayEvents.length} รายการ</span>
                )}
              </div>

              <div className="space-y-1.5">
                {loading ? (
                  <div className="h-5 rounded-md bg-gray-100" />
                ) : shownEvents.map((event) => {
                  const status = statusConfig[event.status] ?? statusConfig.pending;
                  const half = periodLabel(event.period_type);

                  return (
                    <div
                      key={`${event.user_id}-${event.start_date}-${event.end_date}-${event.leave_type_id}-${dayKey}`}
                      className={`rounded-lg border px-2 py-1.5 text-left ${status.cls}`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${status.dot}`} />
                        <span className="min-w-0 truncate text-xs font-bold">
                          {event.user?.full_name ?? event.user?.email ?? 'ไม่ระบุชื่อ'}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] opacity-80">
                        {event.leave_type?.name ?? 'ประเภทการลา'}{half ? ` · ${half}` : ''}
                      </div>
                    </div>
                  );
                })}
                {!loading && dayEvents.length > shownEvents.length && (
                  <div className="rounded-lg bg-gray-100 px-2 py-1 text-[11px] font-semibold text-gray-500">
                    +{dayEvents.length - shownEvents.length} รายการเพิ่มเติม
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
