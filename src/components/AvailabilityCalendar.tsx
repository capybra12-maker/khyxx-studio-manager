import { useMemo, useState } from 'react';
import { Ban, CheckCircle2, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { CalendarAvailability } from '../types';
import { formatDate, todayISO } from '../lib/format';

interface AvailabilityCalendarProps {
  selectedDate: string;
  availability: CalendarAvailability;
  onSelectDate: (date: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AvailabilityCalendar({
  selectedDate,
  availability,
  onSelectDate,
}: AvailabilityCalendarProps) {
  const [cursor, setCursor] = useState(() => {
    if (selectedDate && selectedDate.length === 10) {
      const [y, m] = selectedDate.split('-').map(Number);
      if (y && m) return new Date(y, m - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = todayISO();

  const blockedMap = useMemo(() => {
    const map = new Map<string, string>();
    availability.blocked_dates.forEach((bd) => {
      map.set(bd.blocked_date, bd.reason || 'Unavailable');
    });
    return map;
  }, [availability.blocked_dates]);

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const monthTitle = cursor.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const getDayInfo = (dateKey: string) => {
    const isPast = dateKey < today;
    const blockedReason = blockedMap.get(dateKey);
    const slot = availability.counts[dateKey];
    const taken = (slot?.pending ?? 0) + (slot?.confirmed ?? 0);
    const remaining = Math.max(0, availability.max_per_day - taken);
    const isFull = remaining === 0;
    const isUnavailable = isPast || Boolean(blockedReason) || isFull;
    return { isPast, blockedReason, taken, remaining, isFull, isUnavailable };
  };

  const selectedInfo = selectedDate ? getDayInfo(selectedDate) : null;

  return (
    <div className="rounded-2xl border border-[#e5d9ea] bg-[#fcfafd] p-3.5 sm:p-4 space-y-3">
      {/* Month header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-[#2b1f2d]">{monthTitle}</div>
          <div className="text-[11px] text-[#7c6a80]">
            Tap an open date to check availability & request your slot
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="p-1.5 rounded-lg border border-[#dfd3e3] bg-white hover:bg-[#f4ecf7] cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4 text-[#4e3c52]" />
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="p-1.5 rounded-lg border border-[#dfd3e3] bg-white hover:bg-[#f4ecf7] cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4 text-[#4e3c52]" />
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-[10px] font-bold uppercase tracking-wider text-[#8a788f] py-1"
          >
            {day}
          </div>
        ))}

        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-10 sm:h-11" />;
          }
          const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const info = getDayInfo(dateKey);
          const isSelected = selectedDate === dateKey;
          const isLimited = !info.isUnavailable && info.taken > 0;
          const isToday = dateKey === today;

          let tileClass =
            'bg-white border-[#ebe4ed] text-[#2b1f2d] hover:border-[#6d4674] hover:bg-[#f6eef9] cursor-pointer';
          if (isSelected) {
            tileClass =
              'bg-[#6d4674] border-[#6d4674] text-white shadow-xs cursor-pointer';
          } else if (info.isPast) {
            tileClass =
              'bg-[#f5f2f6] border-transparent text-[#b8abbc] cursor-not-allowed';
          } else if (info.blockedReason || info.isFull) {
            tileClass =
              'bg-[#fdeceb] border-[#f4d0ce] text-[#a54c4c] line-through cursor-not-allowed';
          } else if (isLimited) {
            tileClass =
              'bg-[#fff8e6] border-[#f2dca0] text-[#7a580a] hover:border-[#c9951a] cursor-pointer';
          }

          return (
            <button
              key={dateKey}
              type="button"
              disabled={info.isUnavailable}
              onClick={() => onSelectDate(dateKey)}
              title={
                info.isPast
                  ? 'Past date'
                  : info.blockedReason
                    ? `Unavailable: ${info.blockedReason}`
                    : info.isFull
                      ? 'Fully booked'
                      : `${info.remaining} of ${availability.max_per_day} slots open`
              }
              className={`relative h-10 sm:h-11 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center transition-all ${tileClass} ${
                isToday && !isSelected ? 'ring-1 ring-[#6d4674]/50' : ''
              }`}
            >
              <span>{day}</span>
              {!info.isPast && !isSelected && (
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                    info.blockedReason || info.isFull
                      ? 'bg-[#d06666]'
                      : isLimited
                        ? 'bg-[#d99b1e]'
                        : 'bg-[#2f964c]'
                  }`}
                />
              )}
              {isSelected && (
                <span className="w-1.5 h-1.5 rounded-full mt-0.5 bg-white" />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-[#efe9f1] text-[11px] text-[#6d5b71]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#2f964c]" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#d99b1e]" />
          Limited slots
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#d06666]" />
          Full / Unavailable
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#6d4674]" />
          Selected
        </span>
      </div>

      {/* Selected date summary */}
      {selectedDate && selectedInfo && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs border ${
            selectedInfo.isUnavailable
              ? 'bg-[#fdeceb] border-[#f4c7c4] text-[#9b2c2c]'
              : 'bg-[#eaf5ec] border-[#c8e6cf] text-[#1e5c2f]'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            {selectedInfo.isUnavailable ? (
              <Ban className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>
              {formatDate(selectedDate)} —{' '}
              {selectedInfo.blockedReason
                ? `Unavailable (${selectedInfo.blockedReason})`
                : selectedInfo.isFull
                  ? 'Fully booked'
                  : selectedInfo.isPast
                    ? 'Past date'
                    : `Available (${selectedInfo.remaining} of ${availability.max_per_day} slot${selectedInfo.remaining === 1 ? '' : 's'} left)`}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onSelectDate('')}
            className="p-1 rounded-md hover:bg-black/5 cursor-pointer"
            aria-label="Clear selected date"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
