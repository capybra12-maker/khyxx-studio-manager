import { useMemo, useState } from 'react';
import { Ban, CheckCircle2, ChevronLeft, ChevronRight, LockOpen } from 'lucide-react';
import type {
  Booking,
  BookingUpdateInput,
  CalendarAvailability,
} from '../types';
import { EVENT_CATALOG } from '../lib/catalog';
import { formatDate, todayISO } from '../lib/format';
import { BookingStatusBadge } from './Badges';

interface CalendarTabProps {
  bookings: Booking[];
  availability: CalendarAvailability;
  onOpenBooking: (booking: Booking) => void;
  onUpdateBooking: (id: number, patch: BookingUpdateInput) => Promise<void>;
  onBlockDate: (dateStr: string, reason: string) => Promise<void>;
  onUnblockDate: (dateStr: string) => Promise<void>;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarTab({
  bookings,
  availability,
  onOpenBooking,
  onUpdateBooking,
  onBlockDate,
  onUnblockDate,
}: CalendarTabProps) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayISO());
  const [blockReason, setBlockReason] = useState('Fully booked');
  const [busy, setBusy] = useState(false);
  const [calError, setCalError] = useState<string | null>(null);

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

  const todayStr = todayISO();
  const selectedBookings = bookingsByDate.get(selectedDate) ?? [];
  const selectedActiveCount = selectedBookings.filter(
    (b) => b.booking_status !== 'declined',
  ).length;
  const selectedBlockedReason = blockedMap.get(selectedDate);

  const handleBlock = async () => {
    setBusy(true);
    setCalError(null);
    try {
      await onBlockDate(selectedDate, blockReason);
    } catch (err) {
      setCalError(err instanceof Error ? err.message : 'Could not block date.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnblock = async () => {
    setBusy(true);
    setCalError(null);
    try {
      await onUnblockDate(selectedDate);
    } catch (err) {
      setCalError(err instanceof Error ? err.message : 'Could not unblock date.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickConfirm = async (b: Booking) => {
    setCalError(null);
    try {
      await onUpdateBooking(b.id, {
        booking_status: 'confirmed',
        confirmed_at: new Date().toISOString(),
      });
    } catch (err) {
      setCalError(err instanceof Error ? err.message : 'Could not confirm booking.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#2b1f2d]">{monthTitle}</h2>
            <p className="text-xs text-[#756478]">
              Click any date to confirm pending requests or mark dates unavailable
              (max {availability.max_per_day} bookings/day).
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
                setSelectedDate(todayStr);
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
              return <div key={`empty-${idx}`} className="min-h-[82px] sm:min-h-[100px]" />;
            }
            const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const items = bookingsByDate.get(dateKey) ?? [];
            const activeCount = items.filter((b) => b.booking_status !== 'declined').length;
            const pendingCount = items.filter((b) => b.booking_status === 'pending').length;
            const blockedReason = blockedMap.get(dateKey);
            const isFull = activeCount >= availability.max_per_day;
            const isToday = dateKey === todayStr;
            const isSelected = dateKey === selectedDate;

            return (
              <div
                key={dateKey}
                onClick={() => setSelectedDate(dateKey)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedDate(dateKey);
                  }
                }}
                className={`min-h-[82px] sm:min-h-[100px] rounded-xl border p-1.5 sm:p-2 flex flex-col gap-1 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-[#6d4674] ring-2 ring-[#6d4674]/20 bg-[#f6eef9]'
                    : blockedReason
                      ? 'border-[#f4c7c4] bg-[#fdf1f0]'
                      : isToday
                        ? 'border-[#a789ad] bg-[#faf4fc]'
                        : 'border-[#efe9f1] bg-[#fdfcfd] hover:border-[#d1bdd6]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-xs font-bold px-1.5 rounded-md ${
                      isToday
                        ? 'bg-[#6d4674] text-white'
                        : blockedReason
                          ? 'text-[#9b2c2c]'
                          : 'text-[#5b4860]'
                    }`}
                  >
                    {day}
                  </span>
                  {blockedReason ? (
                    <span className="text-[9px] font-bold text-[#9b2c2c] bg-[#f8d7d5] px-1 rounded">
                      Closed
                    </span>
                  ) : pendingCount > 0 ? (
                    <span className="text-[9px] font-bold text-[#8a610a] bg-[#fef0be] px-1 rounded">
                      {pendingCount} pending
                    </span>
                  ) : isFull ? (
                    <span className="text-[9px] font-bold text-[#9b2c2c] bg-[#fdeceb] px-1 rounded">
                      Full
                    </span>
                  ) : activeCount > 0 ? (
                    <span className="text-[9px] font-semibold text-[#6b5470]">
                      {activeCount}/{availability.max_per_day}
                    </span>
                  ) : null}
                </div>

                <div className="space-y-1 overflow-y-auto thin-scroll">
                  {items.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenBooking(b);
                      }}
                      className={`w-full text-left px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold border truncate cursor-pointer hover:opacity-85 ${
                        b.booking_status === 'pending'
                          ? 'bg-[#fef6dc] text-[#7a5406] border-[#efd684]'
                          : b.booking_status === 'declined'
                            ? 'bg-[#fdeceb] text-[#9b2c2c] border-[#f4c7c4] line-through'
                            : EVENT_CATALOG[b.event_type].badgeColor
                      }`}
                      title={`${b.order_code} · ${b.front_name || b.client_name} (${b.booking_status})`}
                    >
                      {b.booking_status === 'pending' ? '• ' : ''}
                      {b.front_name || b.client_name}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-[#f0eaf2] text-[11px] text-[#6d5b71]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-[#fef6dc] border border-[#efd684]" />
            Pending confirmation
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-[#f4e8f6] border border-[#e5d2e9]" />
            Confirmed event
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-[#fdf1f0] border border-[#f4c7c4]" />
            Unavailable / Closed date
          </span>
        </div>
      </div>

      {/* Selected Day Management Panel */}
      <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#7c6a80]">
              Selected Date
            </div>
            <h3 className="text-lg font-bold text-[#2b1f2d]">
              {formatDate(selectedDate)}
            </h3>
            <p className="text-xs text-[#756478]">
              {selectedBlockedReason
                ? `Closed for clients (${selectedBlockedReason})`
                : `${selectedActiveCount} of ${availability.max_per_day} daily slots used`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedBlockedReason ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleUnblock()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#246e38] hover:bg-[#1e5c2f] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <LockOpen className="w-3.5 h-3.5" />
                Re-open Date
              </button>
            ) : (
              <>
                <input
                  type="text"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Reason (e.g. Holiday)"
                  className="rounded-xl border border-[#ded3e2] px-3 py-2 text-xs w-44"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleBlock()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#fdeceb] hover:bg-[#fbd7d4] border border-[#f2bdb9] text-[#9b2c2c] text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Mark Unavailable
                </button>
              </>
            )}
          </div>
        </div>

        {calError && (
          <div className="rounded-xl bg-[#fdeceb] border border-[#f4c7c4] px-3.5 py-2 text-xs text-[#9b2c2c]">
            {calError}
          </div>
        )}

        {selectedBookings.length === 0 ? (
          <div className="rounded-xl bg-[#faf8fb] border border-dashed border-[#e2d8e6] p-4 text-xs text-[#7c6a80] text-center">
            No bookings scheduled on {formatDate(selectedDate)}.
          </div>
        ) : (
          <div className="divide-y divide-[#f1ebf3] border border-[#ebe4ed] rounded-xl overflow-hidden">
            {selectedBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 bg-white hover:bg-[#faf6fc]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[#2b1f2d]">
                      {b.front_name || b.client_name}
                    </span>
                    <span className="text-[11px] text-[#7c6a80]">
                      ({b.order_code})
                    </span>
                    <BookingStatusBadge status={b.booking_status} />
                  </div>
                  <div className="text-[11px] text-[#756478] mt-0.5">
                    {b.client_name} · {EVENT_CATALOG[b.event_type].shortLabel} ·{' '}
                    {b.platform}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {b.booking_status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => void handleQuickConfirm(b)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#246e38] hover:bg-[#1e5c2f] text-white text-xs font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Confirm
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenBooking(b)}
                    className="px-3 py-1.5 rounded-lg bg-[#f2ebf4] hover:bg-[#e5d8ea] text-[#362038] text-xs font-semibold cursor-pointer"
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
