import { useState } from 'react';
import { Bell, CheckCircle2, Clock3, FileText, Lock, LogOut, X } from 'lucide-react';
import type { AppRole, Booking, StaffSession, StudioSettings } from '../types';
import { EVENT_CATALOG } from '../lib/catalog';
import { formatDate } from '../lib/format';
import { isSupabaseConfigured } from '../lib/supabase';

interface HeaderProps {
  role: AppRole;
  onRoleChange: (role: AppRole) => void;
  staffSession: StaffSession | null;
  onSignOut: () => void;
  settings: StudioSettings;
  bookings: Booking[];
  onOpenBooking?: (booking: Booking) => void;
}

const ROLE_OPTIONS: { id: AppRole; label: string; initial: string }[] = [
  { id: 'client', label: 'Client', initial: 'C' },
  { id: 'employee', label: 'Employee', initial: 'E' },
  { id: 'admin', label: 'Admin', initial: 'A' },
];

export function Header({
  role,
  onRoleChange,
  staffSession,
  onSignOut,
  settings,
  bookings,
  onOpenBooking,
}: HeaderProps) {
  const [bellOpen, setBellOpen] = useState(false);

  const canSeeStaffAlerts =
    role !== 'client' &&
    staffSession !== null &&
    (role === 'employee' || staffSession.role === 'admin');
  const isEmployeeOnly = staffSession?.role === 'employee';
  const myBookings = isEmployeeOnly
    ? bookings.filter(
        (b) =>
          b.assigned_editor.trim().toLowerCase() ===
          (staffSession?.displayName ?? '').trim().toLowerCase(),
      )
    : bookings;

  const pendingConfirmations = isEmployeeOnly
    ? []
    : myBookings.filter((b) => b.booking_status === 'pending');
  const pendingAssignments = myBookings.filter(
    (b) => b.assigned_editor.trim() !== '' && b.assignment_status === 'pending',
  );
  const declinedAssignments = isEmployeeOnly
    ? []
    : myBookings.filter(
        (b) =>
          b.assigned_editor.trim() !== '' && b.assignment_status === 'declined',
      );
  const pendingForms = isEmployeeOnly
    ? []
    : myBookings.filter((b) => !b.form_completed);
  const unpaidOrders = isEmployeeOnly ? [] : myBookings.filter((b) => !b.paid);

  const alertCount = canSeeStaffAlerts
    ? isEmployeeOnly
      ? pendingAssignments.length
      : pendingConfirmations.length +
        declinedAssignments.length +
        pendingForms.length +
        unpaidOrders.length
    : 0;
  const currentInitial = ROLE_OPTIONS.find((r) => r.id === role)?.initial ?? 'C';
  const recentBookings = myBookings.slice(0, 5);

  return (
    <header className="sticky top-0 z-30 bg-[#fbf9f7]/90 backdrop-blur-md border-b border-[#ebe4ed]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 pt-2.5 pb-3">
        {/* Top role switcher matching mockup */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="inline-flex items-center bg-[#efeaf1] p-1 rounded-xl gap-0.5">
            {ROLE_OPTIONS.map((opt) => {
              const active = role === opt.id;
              const locked =
                isSupabaseConfigured &&
                ((opt.id === 'employee' && !staffSession) ||
                  (opt.id === 'admin' && staffSession?.role !== 'admin'));
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onRoleChange(opt.id)}
                  className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-[#362038] shadow-xs'
                      : 'text-[#6c5c70] hover:text-[#362038]'
                  }`}
                >
                  {locked && <Lock className="w-3 h-3 opacity-70" />}
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {staffSession && (
              <>
                <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#f1e9f4] text-[#4d2f52]">
                  Hi, {staffSession.displayName || staffSession.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white border border-[#dfd3e3] text-[#5c4362] hover:bg-[#f4ecf7] cursor-pointer"
                  title={`Signed in as ${staffSession.email} (${staffSession.role})`}
                >
                  <LogOut className="w-3 h-3" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </>
            )}

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                isSupabaseConfigured
                  ? 'bg-[#eaf5ec] text-[#246336] border-[#c8e6cf]'
                  : 'bg-[#fef6dc] text-[#8a610a] border-[#f4df9b]'
              }`}
              title={
                isSupabaseConfigured
                  ? 'Connected live to Supabase database and storage'
                  : 'Running in browser demo mode until Supabase env keys are set'
              }
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isSupabaseConfigured ? 'bg-[#2a8a44]' : 'bg-[#d19a1c]'
                }`}
              />
              {isSupabaseConfigured ? 'Supabase Live' : 'Demo Mode'}
            </span>
          </div>
        </div>

        {/* Plum StudioManager Banner */}
        <div className="relative bg-[#362038] text-white rounded-2xl px-4 sm:px-6 py-3.5 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-base sm:text-lg font-bold tracking-tight leading-tight">
              {settings.studio_name}
            </div>
            <div className="text-[10px] sm:text-[11px] tracking-[0.22em] text-[#d9c7dc] font-medium uppercase mt-0.5">
              {settings.studio_subtitle}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {canSeeStaffAlerts && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setBellOpen((o) => !o)}
                  aria-label="Recent notifications"
                  className="relative w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4 text-white" />
                  {alertCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#e49ab0] text-[#2d1422] text-[10px] font-bold flex items-center justify-center">
                      {Math.min(alertCount, 99)}
                    </span>
                  )}
                </button>

                {bellOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white text-[#2b1f2d] rounded-2xl shadow-xl border border-[#e7deea] overflow-hidden z-50">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[#f0eaf2] bg-[#faf7fb]">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#5b475f]">
                        Studio Activity
                      </span>
                      <button
                        type="button"
                        onClick={() => setBellOpen(false)}
                        className="p-1 text-[#7b6b7f] hover:text-[#362038] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="divide-y divide-[#f2edf4] max-h-80 overflow-y-auto thin-scroll">
                      {recentBookings.length === 0 ? (
                        <div className="p-4 text-xs text-[#7a6b7d] text-center">
                          No bookings yet.
                        </div>
                      ) : (
                        recentBookings.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              setBellOpen(false);
                              onOpenBooking?.(b);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-[#faf7fb] transition-colors flex items-start gap-2.5 cursor-pointer"
                          >
                            <div className="mt-0.5">
                              {b.form_completed ? (
                                <CheckCircle2 className="w-4 h-4 text-[#2e7d44]" />
                              ) : !b.paid ? (
                                <Clock3 className="w-4 h-4 text-[#b37b12]" />
                              ) : (
                                <FileText className="w-4 h-4 text-[#6d4674]" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-[#2e1e31] truncate">
                                {b.order_code} · {b.front_name || b.client_name}
                              </div>
                              <div className="text-[11px] text-[#756478] mt-0.5">
                                {b.assigned_editor &&
                                  b.assignment_status === 'pending' && (
                                    <span className="font-bold text-[#9a6b0a]">
                                      Awaiting reply ·{' '}
                                    </span>
                                  )}
                                {!isEmployeeOnly &&
                                  b.assigned_editor &&
                                  b.assignment_status === 'declined' && (
                                    <span className="font-bold text-[#9b2c2c]">
                                      Declined ·{' '}
                                    </span>
                                  )}
                                {!isEmployeeOnly && b.booking_status === 'pending' && (
                                  <span className="font-bold text-[#9a6b0a]">
                                    Needs confirmation ·{' '}
                                  </span>
                                )}
                                {EVENT_CATALOG[b.event_type]?.shortLabel} ·{' '}
                                {b.form_completed ? 'Form submitted' : 'Waiting for form'} ·{' '}
                                {formatDate(b.booked_date)}
                              </div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="w-9 h-9 rounded-full bg-[#f1e7f4] text-[#362038] text-sm font-bold flex items-center justify-center">
              {currentInitial}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
