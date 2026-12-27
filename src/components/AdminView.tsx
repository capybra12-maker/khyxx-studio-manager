import { useMemo, useState } from 'react';
import {
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  Eye,
  Plus,
  Search,
  Settings,
  Table2,
} from 'lucide-react';
import type {
  Booking,
  BookingApproval,
  BookingUpdateInput,
  CalendarAvailability,
  NewBookingInput,
  ServiceType,
  StudioSettings,
  WorkStatus,
} from '../types';
import { EVENT_CATALOG, SERVICE_CATALOG } from '../lib/catalog';
import {
  exportBookingsCSV,
  formatDate,
  formatPHP,
  formatShortDate,
} from '../lib/format';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  AssignmentStatusBadge,
  BookingStatusBadge,
  FormStatusBadge,
  PlatformPill,
  ServiceBadge,
  ThemePill,
} from './Badges';
import { CalendarTab } from './CalendarTab';
import { SettingsTab } from './SettingsTab';
import { NewBookingModal } from './NewBookingModal';

interface AdminViewProps {
  bookings: Booking[];
  settings: StudioSettings;
  availability: CalendarAvailability;
  onCreateBooking: (input: NewBookingInput) => Promise<Booking>;
  onUpdateBooking: (id: number, patch: BookingUpdateInput) => Promise<void>;
  onBlockDate: (dateStr: string, reason: string) => Promise<void>;
  onUnblockDate: (dateStr: string) => Promise<void>;
  onOpenBooking: (booking: Booking) => void;
  onSaveSettings: (
    next: Omit<StudioSettings, 'id' | 'updated_at'>,
  ) => Promise<void>;
}

export function AdminView({
  bookings,
  settings,
  availability,
  onCreateBooking,
  onUpdateBooking,
  onBlockDate,
  onUnblockDate,
  onOpenBooking,
  onSaveSettings,
}: AdminViewProps) {
  const [tab, setTab] = useState<'tracker' | 'calendar' | 'settings'>('tracker');
  const [showNewModal, setShowNewModal] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<'all' | BookingApproval>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkStatus>('all');
  const [serviceFilter, setServiceFilter] = useState<'all' | ServiceType>('all');
  const [paidFilter, setPaidFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [formFilter, setFormFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const pendingConfirmations = useMemo(
    () => bookings.filter((b) => b.booking_status === 'pending'),
    [bookings],
  );

  const declinedAssignments = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.assigned_editor.trim() !== '' && b.assignment_status === 'declined',
      ),
    [bookings],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (approvalFilter !== 'all' && b.booking_status !== approvalFilter) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (serviceFilter !== 'all' && b.service_availed !== serviceFilter) return false;
      if (paidFilter === 'paid' && !b.paid) return false;
      if (paidFilter === 'unpaid' && b.paid) return false;
      if (formFilter === 'yes' && !b.form_completed) return false;
      if (formFilter === 'no' && b.form_completed) return false;
      if (q) {
        const hay = [
          b.order_code,
          b.client_name,
          b.front_name,
          b.theme,
          b.platform,
          b.assigned_editor,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    bookings,
    search,
    approvalFilter,
    statusFilter,
    serviceFilter,
    paidFilter,
    formFilter,
  ]);

  const handleQuickApproval = async (id: number, next: BookingApproval) => {
    setActionError(null);
    try {
      await onUpdateBooking(id, {
        booking_status: next,
        confirmed_at: next === 'confirmed' ? new Date().toISOString() : null,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not update confirmation status.',
      );
    }
  };

  const kpis = useMemo(() => {
    const totalCollected = bookings.reduce(
      (sum, b) => sum + (Number(b.amount_paid) || 0),
      0,
    );
    const pendingBalance = bookings.reduce((sum, b) => {
      const bal = Math.max(0, (b.amount_due || 0) - (b.amount_paid || 0));
      return sum + bal;
    }, 0);
    const totalCommission = bookings.reduce(
      (sum, b) =>
        sum +
        (b.paid ? Math.round((b.amount_paid * settings.commission_rate) / 100) : 0),
      0,
    );
    return {
      totalBookings: bookings.length,
      totalCollected,
      pendingBalance,
      totalCommission,
    };
  }, [bookings, settings.commission_rate]);

  const copyOrderLink = async (orderCode: string) => {
    const url = `${window.location.origin}${window.location.pathname}?order=${encodeURIComponent(orderCode)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(orderCode);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 pb-16 pt-4 space-y-5">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4 shadow-xs">
          <div className="text-xs font-medium text-[#7c6a80]">Total Bookings</div>
          <div className="text-2xl font-extrabold text-[#2b1f2d] mt-1">
            {kpis.totalBookings}
          </div>
        </div>
        <div className="bg-[#eaf5ec] rounded-2xl border border-[#c8e6cf] p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#246e38]">Total Collected</div>
          <div className="text-2xl font-extrabold text-[#1e5c2f] mt-1">
            {formatPHP(kpis.totalCollected)}
          </div>
        </div>
        <div className="bg-[#fef8e7] rounded-2xl border border-[#f2e2b3] p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#8a610a]">Pending Balance</div>
          <div className="text-2xl font-extrabold text-[#734f06] mt-1">
            {formatPHP(kpis.pendingBalance)}
          </div>
        </div>
        <div className="bg-[#f4ecf7] rounded-2xl border border-[#e3d2e8] p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#5e3964]">
            Editor Share ({settings.commission_rate}%)
          </div>
          <div className="text-2xl font-extrabold text-[#362038] mt-1">
            {formatPHP(kpis.totalCommission)}
          </div>
        </div>
      </div>

      {/* Optional SQL setup notice if new confirmation migration isn't run yet */}
      {isSupabaseConfigured && !availability.schemaReady && (
        <div className="rounded-xl bg-[#fef6dc] border border-[#f2dca0] px-4 py-2.5 text-xs text-[#7a5406] space-y-1">
          <div>
            <strong>One-time database step:</strong> Run these 2 SQL files in
            order inside Supabase SQL Editor to enable booking approval, blocked
            dates, and employee Accept/Decline confirmations:
          </div>
          <div className="flex flex-wrap gap-2">
            <code className="bg-white/75 px-1.5 py-0.5 rounded font-mono text-[11px]">
              20261227163000_booking_confirmation_and_availability.sql
            </code>
            <code className="bg-white/75 px-1.5 py-0.5 rounded font-mono text-[11px]">
              20261227164500_employee_assignment_confirmation.sql
            </code>
            <code className="bg-white/75 px-1.5 py-0.5 rounded font-mono text-[11px]">
              20261227172500_auto_assign_employee_role.sql
            </code>
          </div>
        </div>
      )}

      {/* Declined Employee Assignments Alert */}
      {declinedAssignments.length > 0 && (
        <div className="bg-[#fdf1f0] border border-[#f4c7c4] rounded-2xl p-4 shadow-xs space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#9b2c2c]">
            <Ban className="w-4 h-4 shrink-0" />
            <span>
              Editor declined assignment ({declinedAssignments.length}) — please
              reassign
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
            {declinedAssignments.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-xl border border-[#f2c8c5] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#2b1f2d]">
                    {b.front_name || b.client_name}{' '}
                    <span className="font-normal text-[#7c6a80]">
                      · {b.order_code}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#9b2c2c]">
                    Declined by <strong>{b.assigned_editor}</strong>
                    {b.assignment_note ? ` — "${b.assignment_note}"` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenBooking(b)}
                  className="px-3 py-1.5 rounded-lg bg-[#6d4674] hover:bg-[#5a3960] text-white text-[11px] font-bold cursor-pointer"
                >
                  Reassign
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {actionError && (
        <div className="rounded-xl bg-[#fdeceb] border border-[#f4c7c4] px-4 py-2.5 text-xs text-[#9b2c2c]">
          {actionError}
        </div>
      )}

      {/* Pending Confirmation Queue */}
      {pendingConfirmations.length > 0 && (
        <div className="bg-[#fef9e7] border border-[#f3dfa2] rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#7a5406]">
              <Clock3 className="w-4 h-4 shrink-0" />
              <span>
                Waiting for your confirmation ({pendingConfirmations.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTab('calendar')}
              className="text-xs font-bold text-[#6d4674] hover:underline cursor-pointer"
            >
              Check Calendar →
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {pendingConfirmations.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-xl border border-[#eed999] px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#2b1f2d]">
                    {b.front_name || b.client_name}{' '}
                    <span className="font-normal text-[#7c6a80]">
                      · {b.order_code}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#756478] mt-0.5">
                    {b.client_name} · {EVENT_CATALOG[b.event_type].shortLabel} ·{' '}
                    Requested: <strong>{formatDate(b.event_date)}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleQuickApproval(b.id, 'confirmed')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#246e38] hover:bg-[#1e5c2f] text-white text-[11px] font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQuickApproval(b.id, 'declined')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#fdeceb] hover:bg-[#fbd7d4] text-[#9b2c2c] text-[11px] font-semibold cursor-pointer"
                    title="Mark date unavailable"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    Unavailable
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenBooking(b)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#f2ebf4] hover:bg-[#e5d8ea] text-[#362038] text-[11px] font-semibold cursor-pointer"
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-navigation + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex bg-[#f1ebf3] p-1 rounded-xl gap-1">
          {[
            { id: 'tracker' as const, label: 'Client Tracker', icon: Table2 },
            { id: 'calendar' as const, label: 'Calendar', icon: CalendarDays },
            { id: 'settings' as const, label: 'Settings', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  tab === item.id
                    ? 'bg-white text-[#362038] shadow-xs'
                    : 'text-[#6c5c70] hover:text-[#362038]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
                {item.id === 'calendar' && pendingConfirmations.length > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#fef0be] text-[#8a610a]">
                    {pendingConfirmations.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {tab === 'tracker' && (
            <button
              type="button"
              onClick={() => exportBookingsCSV(filtered, settings.commission_rate)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#ded3e2] bg-white hover:bg-[#faf7fb] text-[#4e3c52] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6d4674] hover:bg-[#5a3960] text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Booking
          </button>
        </div>
      </div>

      {/* TRACKER TAB */}
      {tab === 'tracker' && (
        <div className="bg-white rounded-2xl border border-[#ebe4ed] shadow-xs overflow-hidden">
          {/* Filter bar */}
          <div className="p-3.5 border-b border-[#f0eaf2] flex flex-wrap items-center gap-2.5 bg-[#fcfafd]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#9a869e] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search client, front name, Order ID, theme…"
                className="w-full rounded-xl border border-[#ded3e2] bg-white pl-9 pr-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30"
              />
            </div>

            <select
              value={approvalFilter}
              onChange={(e) =>
                setApprovalFilter(e.target.value as 'all' | BookingApproval)
              }
              className="rounded-xl border border-[#ded3e2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4e3c52]"
            >
              <option value="all">Approval: All</option>
              <option value="pending">Pending Approval</option>
              <option value="confirmed">Confirmed</option>
              <option value="declined">Unavailable</option>
            </select>

            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value as 'all' | ServiceType)}
              className="rounded-xl border border-[#ded3e2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4e3c52]"
            >
              <option value="all">All Services</option>
              {(Object.keys(SERVICE_CATALOG) as ServiceType[]).map((sv) => (
                <option key={sv} value={sv}>
                  {SERVICE_CATALOG[sv].shortLabel}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | WorkStatus)}
              className="rounded-xl border border-[#ded3e2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4e3c52]"
            >
              <option value="all">All Status</option>
              <option value="not_started">Not started</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </select>

            <select
              value={formFilter}
              onChange={(e) => setFormFilter(e.target.value as 'all' | 'yes' | 'no')}
              className="rounded-xl border border-[#ded3e2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4e3c52]"
            >
              <option value="all">Order Form: All</option>
              <option value="yes">Form Submitted</option>
              <option value="no">Pending Form</option>
            </select>

            <select
              value={paidFilter}
              onChange={(e) => setPaidFilter(e.target.value as 'all' | 'paid' | 'unpaid')}
              className="rounded-xl border border-[#ded3e2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4e3c52]"
            >
              <option value="all">Payment: All</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>

          {/* Clean Spreadsheet-Replacement Table */}
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#362038] text-white text-[10px] uppercase tracking-wide">
                  <th className="py-2.5 pl-3 pr-1.5 font-semibold whitespace-nowrap">Client Name</th>
                  <th className="py-2.5 px-1.5 font-semibold whitespace-nowrap">Booked</th>
                  <th className="py-2.5 px-1.5 font-semibold whitespace-nowrap">Service</th>
                  <th className="py-2.5 px-1.5 font-semibold whitespace-nowrap">Front Name</th>
                  <th className="py-2.5 px-1.5 font-semibold whitespace-nowrap">Form</th>
                  <th className="py-2.5 px-1.5 font-semibold whitespace-nowrap">Theme</th>
                  <th className="py-2.5 px-1.5 font-semibold whitespace-nowrap">Platform</th>
                  <th className="py-2.5 px-1.5 font-semibold whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-1.5 font-semibold text-right whitespace-nowrap">Due</th>
                  <th className="py-2.5 px-1 font-semibold text-center whitespace-nowrap">Paid</th>
                  <th className="py-2.5 px-1.5 font-semibold text-right whitespace-nowrap">Paid Amt</th>
                  <th className="py-2.5 px-1.5 font-semibold text-right whitespace-nowrap">
                    {settings.commission_rate}%
                  </th>
                  <th className="py-2.5 px-1.5 font-semibold whitespace-nowrap">Editor</th>
                  <th className="py-2.5 pl-1.5 pr-3 font-semibold text-right whitespace-nowrap sticky right-0 bg-[#362038] shadow-[-6px_0_10px_-6px_rgba(0,0,0,0.22)]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1ebf3] text-[11px]">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={14}
                      className="py-10 text-center text-sm text-[#847287]"
                    >
                      No bookings found. Try adjusting filters or click &ldquo;New
                      Booking&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filtered.map((b) => {
                    const share = b.paid
                      ? Math.round((b.amount_paid * settings.commission_rate) / 100)
                      : 0;
                    return (
                      <tr
                        key={b.id}
                        className="group hover:bg-[#faf6fc] transition-colors"
                      >
                        <td className="py-2 pl-3 pr-1.5 whitespace-nowrap">
                          <div className="font-bold text-[#2b1f2d] text-xs">
                            {b.client_name}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5 whitespace-nowrap">
                            <span className="text-[10px] text-[#7c6a80]">
                              {b.order_code}
                            </span>
                            {b.booking_status !== 'confirmed' && (
                              <BookingStatusBadge status={b.booking_status} />
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-1.5 text-[#5b4860] whitespace-nowrap">
                          {formatShortDate(b.booked_date)}
                        </td>
                        <td className="py-2 px-1.5 whitespace-nowrap">
                          <ServiceBadge service={b.service_availed} />
                        </td>
                        <td className="py-2 px-1.5 font-medium text-[#2b1f2d] whitespace-nowrap">
                          {b.front_name || <span className="text-[#b0a2b3]">—</span>}
                        </td>
                        <td className="py-2 px-1.5 whitespace-nowrap">
                          <FormStatusBadge completed={b.form_completed} />
                        </td>
                        <td className="py-2 px-1.5 whitespace-nowrap">
                          <ThemePill theme={b.theme} />
                        </td>
                        <td className="py-2 px-1.5 whitespace-nowrap">
                          <PlatformPill platform={b.platform} />
                        </td>
                        <td className="py-2 px-1.5 whitespace-nowrap">
                          <select
                            value={b.status}
                            onChange={(e) =>
                              void onUpdateBooking(b.id, {
                                status: e.target.value as WorkStatus,
                              })
                            }
                            className="rounded-lg border border-[#dfd3e3] bg-white px-1.5 py-1 text-[11px] font-semibold text-[#362038]"
                          >
                            <option value="not_started">Not started</option>
                            <option value="in_progress">In progress</option>
                            <option value="completed">Completed</option>
                          </select>
                        </td>
                        <td className="py-2 px-1.5 text-right font-semibold text-[#2b1f2d] whitespace-nowrap">
                          {formatPHP(b.amount_due)}
                        </td>
                        <td className="py-2 px-1 text-center">
                          <input
                            type="checkbox"
                            checked={b.paid}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              void onUpdateBooking(b.id, {
                                paid: checked,
                                amount_paid:
                                  checked && b.amount_paid === 0
                                    ? b.amount_due
                                    : checked
                                      ? b.amount_paid
                                      : 0,
                              });
                            }}
                            aria-label={`Mark ${b.order_code} as paid`}
                            className="w-3.5 h-3.5 accent-[#6d4674] cursor-pointer"
                          />
                        </td>
                        <td className="py-2 px-1.5 text-right font-semibold text-[#246e38] whitespace-nowrap">
                          {b.amount_paid > 0 ? formatPHP(b.amount_paid) : '—'}
                        </td>
                        <td className="py-2 px-1.5 text-right font-semibold text-[#6d4674] whitespace-nowrap">
                          {share > 0 ? formatPHP(share) : '—'}
                        </td>
                        <td className="py-2 px-1.5 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <select
                              value={b.assigned_editor}
                              onChange={(e) => {
                                const nextEditor = e.target.value;
                                void onUpdateBooking(b.id, {
                                  assigned_editor: nextEditor,
                                  assignment_status: 'pending',
                                  assignment_note: '',
                                  assignment_responded_at: null,
                                });
                              }}
                              className="rounded-lg border border-[#dfd3e3] bg-white px-1.5 py-1 text-[11px] font-semibold text-[#362038]"
                            >
                              <option value="">Unassigned</option>
                              {settings.editors.map((ed) => (
                                <option key={ed} value={ed}>
                                  {ed}
                                </option>
                              ))}
                            </select>
                            {b.assigned_editor.trim() !== '' && (
                              <span title={b.assignment_note || undefined}>
                                <AssignmentStatusBadge
                                  status={b.assignment_status}
                                />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 pl-1.5 pr-3 whitespace-nowrap sticky right-0 bg-white group-hover:bg-[#faf6fc] shadow-[-6px_0_10px_-6px_rgba(54,32,56,0.12)]">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => copyOrderLink(b.order_code)}
                              title="Copy client order form link"
                              className="p-1 rounded-lg hover:bg-[#efe6f2] text-[#6d4674] cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenBooking(b)}
                              title="View full details"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#f2ebf4] hover:bg-[#e5d8ea] text-[#432648] font-semibold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                          </div>
                          {copiedId === b.order_code && (
                            <div className="text-[10px] text-[#246e38] text-right font-semibold mt-0.5">
                              Link copied!
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CALENDAR TAB */}
      {tab === 'calendar' && (
        <CalendarTab
          bookings={bookings}
          availability={availability}
          onOpenBooking={onOpenBooking}
          onUpdateBooking={onUpdateBooking}
          onBlockDate={onBlockDate}
          onUnblockDate={onUnblockDate}
        />
      )}

      {/* SETTINGS TAB */}
      {tab === 'settings' && (
        <SettingsTab settings={settings} onSave={onSaveSettings} />
      )}

      {showNewModal && (
        <NewBookingModal
          settings={settings}
          onClose={() => setShowNewModal(false)}
          onCreate={async (input) => {
            await onCreateBooking(input);
          }}
        />
      )}
    </div>
  );
}
