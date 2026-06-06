'use client';

import { useState, useRef, useEffect } from 'react';

const MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];
const DAY_HEADERS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

export function isoFromDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatThaiDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y + 543}`;
}

interface Props {
  value: string;
  onChange: (iso: string) => void;
  disabledDates?: Set<string>;
  minDate?: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
}

export default function DatePicker({
  value, onChange, disabledDates = new Set(), minDate, label, placeholder = 'เลือกวันที่', required,
}: Props) {
  const now = new Date();
  const todayIso = isoFromDate(now);

  const initY = value ? parseInt(value.split('-')[0]) : now.getFullYear();
  const initM = value ? parseInt(value.split('-')[1]) - 1 : now.getMonth();

  const [open, setOpen] = useState(false);
  const [viewY, setViewY] = useState(initY);
  const [viewM, setViewM] = useState(initM);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value) {
      setViewY(parseInt(value.split('-')[0]));
      setViewM(parseInt(value.split('-')[1]) - 1);
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  function prevMonth() {
    if (viewM === 0) { setViewY(y => y - 1); setViewM(11); }
    else setViewM(m => m - 1);
  }
  function nextMonth() {
    if (viewM === 11) { setViewY(y => y + 1); setViewM(0); }
    else setViewM(m => m + 1);
  }

  function isDisabled(d: Date): boolean {
    const dw = d.getDay();
    if (dw === 0 || dw === 6) return true;
    const iso = isoFromDate(d);
    if (minDate && iso < minDate) return true;
    if (disabledDates.has(iso)) return true;
    return false;
  }

  const firstDay = new Date(viewY, viewM, 1).getDay();
  const daysInMonth = new Date(viewY, viewM + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(viewY, viewM, i + 1)),
  ];

  return (
    <div ref={ref} className="relative">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border-2 bg-white text-left transition-all ${
          open ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-200 hover:border-blue-300'
        }`}
      >
        <span className={`text-sm ${value ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>
          {value ? formatThaiDate(value) : placeholder}
        </span>
        <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-50 mt-2 left-0 bg-white rounded-2xl border border-gray-100 shadow-2xl p-4 w-72">
          {/* Month nav */}
          <div className="flex items-center justify-between mb-3">
            <button type="button" onClick={prevMonth}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <span className="text-sm font-semibold text-gray-800">
              {MONTHS[viewM]} {viewY + 543}
            </span>
            <button type="button" onClick={nextMonth}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 mb-1">
            {DAY_HEADERS.map((d, i) => (
              <div key={d} className={`text-center text-xs font-medium py-1 ${
                i === 0 || i === 6 ? 'text-red-400' : 'text-gray-400'
              }`}>{d}</div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-y-0.5">
            {cells.map((d, i) => {
              if (!d) return <div key={`e-${i}`} />;
              const iso = isoFromDate(d);
              const disabled = isDisabled(d);
              const selected = iso === value;
              const isToday = iso === todayIso;
              const isWeekend = d.getDay() === 0 || d.getDay() === 6;
              const isHoliday = disabledDates.has(iso);

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={disabled}
                  onClick={() => { onChange(iso); setOpen(false); }}
                  className={`w-full aspect-square flex items-center justify-center text-sm rounded-lg transition-colors ${
                    selected
                      ? 'bg-blue-600 text-white font-semibold'
                      : disabled
                      ? isWeekend
                        ? 'text-red-200 cursor-not-allowed'
                        : isHoliday
                        ? 'text-orange-200 line-through cursor-not-allowed'
                        : 'text-gray-200 cursor-not-allowed'
                      : isToday
                      ? 'ring-2 ring-blue-400 text-blue-700 font-semibold hover:bg-blue-50'
                      : 'text-gray-700 hover:bg-blue-50 hover:text-blue-600'
                  }`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-3 text-xs text-gray-400">
            <span className="text-red-300 font-medium">ส/อา</span><span>= หยุดสุดสัปดาห์</span>
            <span className="text-orange-200 line-through font-medium">15</span><span>= วันหยุดราชการ</span>
          </div>
        </div>
      )}
    </div>
  );
}
