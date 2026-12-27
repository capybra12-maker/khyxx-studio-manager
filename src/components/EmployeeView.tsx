import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Eye,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  AssignmentStatus,
  Booking,
  BookingUpdateInput,
  StaffSession,
  StudioSettings,
  WorkStatus,
} from '../types';
import { formatDate, formatPHP, greetingForNow } from '../lib/format';
import {
  AssignmentStatusBadge,
  BookingStatusBadge,
  EventBadge,
  FormStatusBadge,
  ServiceBadge,
  ThemePill,
} from './Badges';

interface EmployeeViewProps {
  bookings: Booking[];
  settings: StudioSettings;
  staffSession: StaffSession | null;
  onUpdateBooking: (id: number, patch: BookingUpdateInput) => Promise<void>;
  onOpenBooking: (booking: Booking) => void;
}

export function EmployeeView({
  bookings,
  settings,
  staffSession,
  onUpdateBooking,
  onOpenBooking,
}: EmployeeViewProps) {
  const isIndividualEmployee = staffSession?.role === 'employee';
  const myName = staffSession?.displayName?.trim() || 'Editor';

  // Admin previewing Employee tab can filter by any editor; individual employees see only their own!
  const [selectedEditor, setSelectedEditor] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkStatus>('all');
  const [search, setSearch] = useState('');
  const [responseNotes, setResponseNotes] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const visibleToMe = useMemo(() => {
    if (isIndividualEmployee) {
      return bookings.filter(
        (b) =>
          b.assigned_editor.trim().toLowerCase() === myName.toLowerCase(),
      );
    }
    if (selectedEditor === 'UNASSIGNED') {
      return bookings.filter((b) => b.assigned_editor === '');
    }
    if (selectedEditor !== 'ALL') {
      return bookings.filter(
        (b) =>
          b.assigned_editor.toLowerCase() === selectedEditor.toLowerCase(),
      );
    }
    return bookings;
  }, [bookings, isIndividualEmployee, myName, selectedEditor]);

  const pendingAssignments = useMemo(
    () =>
      visibleToMe.filter(
        (b) =>
          b.assigned_editor.trim() !== '' && b.assignment_status === 'pending',
      ),
    [visibleToMe],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleToMe.filter((b) => {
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
  }, [visibleToMe, statusFilter, search]);

  const stats = useMemo(() => {
    const awaiting = visibleToMe.filter(
      (b) =>
        b.assigned_editor.trim() !== '' && b.assignment_status === 'pending',
    ).length;
    const inProgress = visibleToMe.filter(
      (b) => b.status === 'in_progress' && b.assignment_status !== 'declined',
    ).length;
    const commission = visibleToMe.reduce(
      (sum, b) =>
        sum +
        (b.paid && b.assignment_status !== 'declined'
          ? Math.round((b.amount_paid * settings.commission_rate) / 100)
          : 0),
      0,
    );
    return {
      total: visibleToMe.length,
      awaiting,
      inProgress,
      commission,
    };
  }, [visibleToMe, settings.commission_rate]);

  const handleRespond = async (booking: Booking, next: AssignmentStatus) => {
    setBusyId(booking.id);
    setActionError(null);
    try {
      await onUpdateBooking(booking.id, {
        assignment_status: next,
        assignment_note: (responseNotes[booking.id] ?? '').trim(),
        assignment_responded_at: new Date().toISOString(),
      });
      setResponseNotes((prev) => {
        const copy = { ...prev };
        delete copy[booking.id];
        return copy;
      });
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not save your response. Please try again.',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 pb-16 pt-4 space-y-5">
      {/* Personal Greeting Card */}
      <div className="rounded-2xl bg-gradient-to-r from-[#f3eaf6] to-[#faf4f8] border border-[#e5d6ea] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#6f4b75]">
            <Sparkles className="w-3.5 h-3.5" />
            {isIndividualEmployee ? 'Personal Editor Workspace' : 'Editor Workspace'}
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#2b1f2d] tracking-tight">
            {staffSession
              ? `${greetingForNow()}, ${myName}!`
              : 'Welcome back, Editor!'}
          </h1>
          <p className="text-xs sm:text-sm text-[#604c63]">
            {isIndividualEmployee
              ? 'Only projects assigned to your account appear here. Accept or decline new assignments anytime.'
              : 'Viewing all editors (Admin preview). Pick an editor below to inspect their queue.'}
          </p>
        </div>

        {pendingAssignments.length > 0 && (
          <div className="rounded-xl bg-[#fef6dc] border border-[#f2dca0] px-4 py-2.5 text-xs font-bold text-[#7a5406] shrink-0 flex items-center gap-2">
            <Clock3 className="w-4 h-4" />
            {pendingAssignments.length} project
            {pendingAssignments.length === 1 ? '' : 's'} waiting for your reply
          </div>
        )}
      </div>

      {/* Admin-only editor switcher (hidden for individual employee accounts) */}
      {!isIndividualEmployee && (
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
      )}

      {actionError && (
        <div className="rounded-xl bg-[#fdeceb] border border-[#f4c7c4] px-4 py-2.5 text-xs text-[#9b2c2c]">
          {actionError}
        </div>
      )}

      {/* Pending Assignment Acceptance Queue */}
      {pendingAssignments.length > 0 && (
        <section className="bg-[#fef9e7] border border-[#f3dfa2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#7a5406]">
            <Clock3 className="w-4 h-4 shrink-0" />
            <span>
              New Assignments — Do you accept? ({pendingAssignments.length})
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingAssignments.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-xl border border-[#eed999] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#6d4674] bg-[#f3ecf5] px-2 py-0.5 rounded-full">
                      {b.order_code}
                    </span>
                    <EventBadge eventType={b.event_type} />
                    <ServiceBadge service={b.service_availed} />
                  </div>
                  <span className="text-[11px] font-semibold text-[#756478]">
                    For: <strong className="text-[#362038]">{b.assigned_editor}</strong>
                  </span>
                </div>

                <div>
                  <div className="text-sm font-bold text-[#2b1f2d]">
                    {b.front_name || b.client_name}
                  </div>
                  <div className="text-xs text-[#756478]">
                    Event: {formatDate(b.event_date)} · Theme:{' '}
                    {b.theme || 'Not specified'}
                  </div>
                </div>

                <input
                  type="text"
                  value={responseNotes[b.id] ?? ''}
                  onChange={(e) =>
                    setResponseNotes((prev) => ({ ...prev, [b.id]: e.target.value }))
                  }
                  placeholder="Optional note (e.g. starting tonight / busy this week)"
                  className="w-full rounded-lg border border-[#e3d7e6] px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#6d4674]/25"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => void handleRespond(b, 'accepted')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#246e38] hover:bg-[#1e5c2f] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Accept Project
                  </button>
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => void handleRespond(b, 'declined')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#fdeceb] hover:bg-[#fbd7d4] border border-[#f2bdb9] text-[#9b2c2c] text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenBooking(b)}
                    className="ml-auto px-3 py-2 rounded-lg bg-[#f2ebf4] hover:bg-[#e5d8ea] text-[#362038] text-xs font-semibold cursor-pointer"
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4">
          <div className="text-xs font-medium text-[#7c6a80]">
            {isIndividualEmployee ? 'Assigned to You' : 'Shown Orders'}
          </div>
          <div className="text-2xl font-extrabold text-[#2b1f2d] mt-1">
            {stats.total}
          </div>
        </div>
        <div className="bg-[#fef8e7] rounded-2xl border border-[#f2e2b3] p-4">
          <div className="text-xs font-semibold text-[#8a610a]">
            Awaiting Reply
          </div>
          <div className="text-2xl font-extrabold text-[#734f06] mt-1">
            {stats.awaiting}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4">
          <div className="text-xs font-medium text-[#7c6a80]">In Progress</div>
          <div className="text-2xl font-extrabold text-[#9a6b0d] mt-1">
            {stats.inProgress}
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
          {isIndividualEmployee
            ? 'You have no assigned projects yet. New assignments will appear here automatically!'
            : 'No orders match your filter right now.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((b) => {
            const share = b.paid
              ? Math.round((b.amount_paid * settings.commission_rate) / 100)
              : 0;
            const isAssigned = b.assigned_editor.trim() !== '';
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
                    {isAssigned && (
                      <AssignmentStatusBadge status={b.assignment_status} />
                    )}
                    <span className="text-[#7c6a80]">
                      {settings.commission_rate}%:{' '}
                      <strong className="text-[#246e38]">
                        {b.paid ? formatPHP(share) : 'Unpaid'}
                      </strong>
                    </span>
                  </div>

                  {b.assignment_note && (
                    <div className="text-[11px] text-[#5e4a62] bg-[#faf7fb] rounded-lg px-2.5 py-1.5 border border-[#efe7f1]">
                      Note: {b.assignment_note}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#f2edf4]">
                  {isAssigned && b.assignment_status === 'pending' ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => void handleRespond(b, 'accepted')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#246e38] hover:bg-[#1e5c2f] text-white text-xs font-bold cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => void handleRespond(b, 'declined')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#fdeceb] text-[#9b2c2c] text-xs font-semibold cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  ) : (
                    <select
                      value={b.status}
                      disabled={b.assignment_status === 'declined'}
                      onChange={(e) =>
                        void onUpdateBooking(b.id, {
                          status: e.target.value as WorkStatus,
                        })
                      }
                      className="rounded-lg border border-[#ded3e2] bg-[#faf8fb] px-2.5 py-1.5 text-xs font-semibold text-[#362038] disabled:opacity-50"
                    >
                      <option value="not_started">Not started</option>
                      <option value="in_progress">In progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  )}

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
