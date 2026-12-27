import { useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import type {
  Booking,
  BookingUpdateInput,
  StudioSettings,
  WorkStatus,
} from '../types';
import { formatDate, formatPHP } from '../lib/format';
import {
  BookingStatusBadge,
  EventBadge,
  FormStatusBadge,
  ServiceBadge,
  ThemePill,
} from './Badges';

interface EmployeeViewProps {
  bookings: Booking[];
  settings: StudioSettings;
  onUpdateBooking: (id: number, patch: BookingUpdateInput) => Promise<void>;
  onOpenBooking: (booking: Booking) => void;
}

export function EmployeeView({
  bookings,
  settings,
  onUpdateBooking,
  onOpenBooking,
}: EmployeeViewProps) {
  const [selectedEditor, setSelectedEditor] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkStatus>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (selectedEditor === 'UNASSIGNED' && b.assigned_editor !== '') return false;
      if (
        selectedEditor !== 'ALL' &&
        selectedEditor !== 'UNASSIGNED' &&
        b.assigned_editor.toLowerCase() !== selectedEditor.toLowerCase()
      ) {
        return false;
      }
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (q) {
        const hay = [
          b.order_code,
          b.client_name,
          b.front_name,
          b.theme,
          b.assigned_editor,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, selectedEditor, statusFilter, search]);

  const stats = useMemo(() => {
    const inProgress = filtered.filter((b) => b.status === 'in_progress').length;
    const completed = filtered.filter((b) => b.status === 'completed').length;
    const commission = filtered.reduce(
      (sum, b) =>
        sum +
        (b.paid ? Math.round((b.amount_paid * settings.commission_rate) / 100) : 0),
      0,
    );
    return { total: filtered.length, inProgress, completed, commission };
  }, [filtered, settings.commission_rate]);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 pb-16 pt-4 space-y-5">
      {/* Editor Selector */}
      <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#2b1f2d]">
              Editor Workspace
            </h1>
            <p className="text-xs sm:text-sm text-[#746377]">
              Pick your name to view assigned orders, copy client details, and update progress.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL', label: 'All Orders' },
            ...settings.editors.map((ed) => ({ id: ed, label: ed })),
            { id: 'UNASSIGNED', label: 'Unassigned' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedEditor(opt.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                selectedEditor === opt.id
                  ? 'bg-[#362038] text-white border-[#362038]'
                  : 'bg-[#faf7fb] text-[#58455c] border-[#e2d8e6] hover:border-[#6d4674]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4">
          <div className="text-xs font-medium text-[#7c6a80]">Shown Orders</div>
          <div className="text-2xl font-extrabold text-[#2b1f2d] mt-1">
            {stats.total}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4">
          <div className="text-xs font-medium text-[#7c6a80]">In Progress</div>
          <div className="text-2xl font-extrabold text-[#9a6b0d] mt-1">
            {stats.inProgress}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4">
          <div className="text-xs font-medium text-[#7c6a80]">Completed</div>
          <div className="text-2xl font-extrabold text-[#246e38] mt-1">
            {stats.completed}
          </div>
        </div>
        <div className="bg-[#f4ecf7] rounded-2xl border border-[#e3d2e8] p-4">
          <div className="text-xs font-semibold text-[#5e3964]">
            {settings.commission_rate}% Share (Paid)
          </div>
          <div className="text-2xl font-extrabold text-[#362038] mt-1">
            {formatPHP(stats.commission)}
          </div>
        </div>
      </div>

      {/* Search & status filter */}
      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#9a869e] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, client, theme…"
            className="w-full bg-white rounded-xl border border-[#ded3e2] pl-10 pr-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'not_started', label: 'Not started' },
            { id: 'in_progress', label: 'In progress' },
            { id: 'completed', label: 'Completed' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStatusFilter(s.id as 'all' | WorkStatus)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                statusFilter === s.id
                  ? 'bg-[#6d4674] text-white border-[#6d4674]'
                  : 'bg-white text-[#5c4a60] border-[#e2d8e6] hover:bg-[#faf7fb]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Task Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#ebe4ed] p-10 text-center text-sm text-[#7c6a80]">
          No orders match your filter right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((b) => {
            const share = b.paid
              ? Math.round((b.amount_paid * settings.commission_rate) / 100)
              : 0;
            return (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-[#ebe4ed] p-4 shadow-xs hover:border-[#cbb6d1] transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-[#6d4674] bg-[#f3ecf5] px-2 py-0.5 rounded-full">
                        {b.order_code}
                      </span>
                      <EventBadge eventType={b.event_type} />
                      <ServiceBadge service={b.service_availed} />
                      {b.booking_status !== 'confirmed' && (
                        <BookingStatusBadge status={b.booking_status} />
                      )}
                    </div>
                    <FormStatusBadge completed={b.form_completed} />
                  </div>

                  <div>
                    <div className="text-base font-bold text-[#2b1f2d]">
                      {b.front_name || b.client_name}
                    </div>
                    <div className="text-xs text-[#756478]">
                      Client: {b.client_name} · Event: {formatDate(b.event_date)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <ThemePill theme={b.theme} />
                    <span className="text-[#7c6a80]">
                      Editor:{' '}
                      <strong className="text-[#362038]">
                        {b.assigned_editor || 'Unassigned'}
                      </strong>
                    </span>
                    <span className="text-[#7c6a80]">
                      {settings.commission_rate}%:{' '}
                      <strong className="text-[#246e38]">
                        {b.paid ? formatPHP(share) : 'Unpaid'}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#f2edf4]">
                  <select
                    value={b.status}
                    onChange={(e) =>
                      void onUpdateBooking(b.id, {
                        status: e.target.value as WorkStatus,
                      })
                    }
                    className="rounded-lg border border-[#ded3e2] bg-[#faf8fb] px-2.5 py-1.5 text-xs font-semibold text-[#362038]"
                  >
                    <option value="not_started">Not started</option>
                    <option value="in_progress">In progress</option>
                    <option value="completed">Completed</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => onOpenBooking(b)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6d4674] hover:bg-[#5a3960] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Open Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
