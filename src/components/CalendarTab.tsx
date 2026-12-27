import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Booking } from '../types';
import { EVENT_CATALOG } from '../lib/catalog';

interface CalendarTabProps {
  bookings: Booking[];
  onOpenBooking: (booking: Booking) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarTab({ bookings, onOpenBooking }: CalendarTabProps) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const bookingsByDate = useMemo(() => {
    const map = new Map<string, Booking[]>();
    bookings.forEach((b) => {
      if (!b.event_date) return;
      const list = map.get(b.event_date) ?? [];
      list.push(b);
      map.set(b.event_date, list);
    });
    return map;
  }, [bookings]);

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const monthTitle = cursor.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4 sm:p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[#2b1f2d]">{monthTitle}</h2>
          <p className="text-xs text-[#756478]">
            Shows client event dates so you can spot busy weeks at a glance.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="p-2 rounded-lg border border-[#e2d8e6] hover:bg-[#faf7fb] cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4 text-[#4e3c52]" />
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
            className="px-3 py-1.5 rounded-lg border border-[#e2d8e6] text-xs font-semibold text-[#4e3c52] hover:bg-[#faf7fb] cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="p-2 rounded-lg border border-[#e2d8e6] hover:bg-[#faf7fb] cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4 text-[#4e3c52]" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-center text-[11px] font-bold uppercase tracking-wider text-[#847287] py-1.5"
          >
            {day}
          </div>
        ))}

        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="min-h-[76px] sm:min-h-[96px]" />;
          }
          const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const items = bookingsByDate.get(dateKey) ?? [];
          const isToday = dateKey === todayStr;

          return (
            <div
              key={dateKey}
              className={`min-h-[76px] sm:min-h-[96px] rounded-xl border p-1.5 sm:p-2 flex flex-col gap-1 ${
                isToday
                  ? 'border-[#6d4674] bg-[#f8f2fa]'
                  : 'border-[#efe9f1] bg-[#fdfcfd]'
              }`}
            >
              <span
                className={`text-xs font-bold self-start px-1.5 rounded-md ${
                  isToday ? 'bg-[#6d4674] text-white' : 'text-[#5b4860]'
                }`}
              >
                {day}
              </span>
              <div className="space-y-1 overflow-y-auto thin-scroll">
                {items.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onOpenBooking(b)}
                    className={`w-full text-left px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold border truncate cursor-pointer hover:opacity-85 ${
                      EVENT_CATALOG[b.event_type].badgeColor
                    }`}
                    title={`${b.order_code} · ${b.front_name || b.client_name}`}
                  >
                    {b.front_name || b.client_name}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
