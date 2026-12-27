import { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  FileText,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Booking,
  BookingApproval,
  BookingUpdateInput,
  StudioSettings,
  WorkStatus,
} from '../types';
import {
  EVENT_CATALOG,
  getAddonLabel,
  getOrderFormSections,
  SERVICE_CATALOG,
} from '../lib/catalog';
import { formatBytes, formatDate, formatPHP } from '../lib/format';
import {
  AssignmentStatusBadge,
  BookingStatusBadge,
  EventBadge,
  FormStatusBadge,
  PlatformPill,
  ServiceBadge,
} from './Badges';

interface OrderDetailDrawerProps {
  booking: Booking | null;
  settings: StudioSettings;
  isAdmin: boolean;
  onClose: () => void;
  onUpdate: (id: number, patch: BookingUpdateInput) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
}

export function OrderDetailDrawer({
  booking,
  settings,
  isAdmin,
  onClose,
  onUpdate,
  onDelete,
}: OrderDetailDrawerProps) {
  const [status, setStatus] = useState<WorkStatus>('not_started');
  const [availabilityNote, setAvailabilityNote] = useState('');
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [editor, setEditor] = useState('');
  const [notes, setNotes] = useState('');
  const [paid, setPaid] = useState(false);
  const [amountDue, setAmountDue] = useState('0');
  const [amountPaid, setAmountPaid] = useState('0');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!booking) return;
    setStatus(booking.status);
    setAvailabilityNote(booking.availability_note ?? '');
    setDecisionError(null);
    setEditor(booking.assigned_editor);
    setNotes(booking.staff_notes);
    setPaid(booking.paid);
    setAmountDue(String(booking.amount_due));
    setAmountPaid(String(booking.amount_paid));
    setConfirmDelete(false);
    setSavedNotice(false);
  }, [booking]);

  if (!booking) return null;

  const handleDecision = async (nextStatus: BookingApproval) => {
    setDecisionBusy(true);
    setDecisionError(null);
    try {
      await onUpdate(booking.id, {
        booking_status: nextStatus,
        availability_note: availabilityNote.trim(),
        confirmed_at:
          nextStatus === 'confirmed' ? new Date().toISOString() : null,
      });
    } catch (err) {
      setDecisionError(
        err instanceof Error ? err.message : 'Could not update confirmation status.',
      );
    } finally {
      setDecisionBusy(false);
    }
  };

  const sections = getOrderFormSections(booking.event_type, booking.selected_addons);
  const commission = Math.round(
    ((Number(amountPaid) || 0) * settings.commission_rate) / 100,
  );

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyAllDetails = async () => {
    const lines = [
      `Order ID: ${booking.order_code}`,
      `Client: ${booking.client_name}`,
      `Front Name: ${booking.front_name || '-'}`,
      `Event: ${EVENT_CATALOG[booking.event_type].label}`,
      `Service: ${SERVICE_CATALOG[booking.service_availed].label}`,
      `Event Date: ${formatDate(booking.event_date)}`,
      `Theme: ${booking.theme || '-'}`,
      '',
    ];
    sections.forEach((sec) => {
      const filled = sec.fields.filter((f) => booking.form_data[f.key]?.trim());
      if (filled.length === 0) return;
      lines.push(`--- ${sec.title} ---`);
      filled.forEach((f) => lines.push(`${f.label}: ${booking.form_data[f.key]}`));
      lines.push('');
    });
    await handleCopy('__all__', lines.join('\n'));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const editorChanged =
        isAdmin &&
        editor.trim().toLowerCase() !==
          booking.assigned_editor.trim().toLowerCase();
      await onUpdate(booking.id, {
        status,
        staff_notes: notes,
        ...(isAdmin
          ? {
              assigned_editor: editor,
              ...(editorChanged
                ? {
                    assignment_status: 'pending' as const,
                    assignment_note: '',
                    assignment_responded_at: null,
                  }
                : {}),
              paid,
              amount_due: Number(amountDue) || 0,
              amount_paid: Number(amountPaid) || 0,
            }
          : {}),
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#231425]/40 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-[#fbf9f7] h-full shadow-2xl flex flex-col border-l border-[#e6dce8]">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#ebe4ed] flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-wider text-[#6d4674] bg-[#f2ebf4] px-2.5 py-0.5 rounded-full">
                {booking.order_code}
              </span>
              <EventBadge eventType={booking.event_type} />
              <ServiceBadge service={booking.service_availed} />
              <BookingStatusBadge status={booking.booking_status} />
            </div>
            <h3 className="text-lg font-bold text-[#2b1f2d] mt-1.5">
              {booking.front_name || booking.client_name}
            </h3>
            <p className="text-xs text-[#756478]">
              Client: <strong>{booking.client_name}</strong>
              {booking.client_contact ? ` · ${booking.client_contact}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#f0eaf2] text-[#6d5b71] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto thin-scroll p-5 space-y-4">
          {/* Quick Metadata */}
          <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <div className="text-[#85728a]">Booked</div>
              <div className="font-semibold text-[#2b1f2d] mt-0.5">
                {formatDate(booking.booked_date)}
              </div>
            </div>
            <div>
              <div className="text-[#85728a]">Event Date</div>
              <div className="font-semibold text-[#2b1f2d] mt-0.5">
                {formatDate(booking.event_date)}
              </div>
            </div>
            <div>
              <div className="text-[#85728a]">Platform</div>
              <div className="mt-0.5">
                <PlatformPill platform={booking.platform} />
              </div>
            </div>
            <div>
              <div className="text-[#85728a]">Order Form</div>
              <div className="mt-0.5">
                <FormStatusBadge completed={booking.form_completed} />
              </div>
            </div>
          </div>

          {/* Admin Booking Confirmation Panel */}
          {isAdmin && (
            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                booking.booking_status === 'pending'
                  ? 'bg-[#fef9e7] border-[#f3dfa2]'
                  : booking.booking_status === 'declined'
                    ? 'bg-[#fdf1f0] border-[#f4c7c4]'
                    : 'bg-[#f2faf4] border-[#c8e6cf]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#3b293e]">
                  Booking Date Confirmation
                </h4>
                <BookingStatusBadge status={booking.booking_status} />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5c4a60] mb-1">
                  Optional message to client (shown on Track Order)
                </label>
                <input
                  type="text"
                  value={availabilityNote}
                  onChange={(e) => setAvailabilityNote(e.target.value)}
                  placeholder="e.g. Slot reserved! Or suggest another open date…"
                  className="w-full rounded-xl border border-[#dfd3e3] bg-white px-3 py-2 text-xs"
                />
              </div>

              {decisionError && (
                <div className="text-xs text-[#9b2c2c] bg-white/80 border border-[#f4c7c4] rounded-lg px-3 py-1.5">
                  {decisionError}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={decisionBusy}
                  onClick={() => void handleDecision('confirmed')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#246e38] hover:bg-[#1e5c2f] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Confirm Booking
                </button>
                <button
                  type="button"
                  disabled={decisionBusy}
                  onClick={() => void handleDecision('pending')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#e5c977] text-[#7a5406] hover:bg-[#fef6dc] text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Clock3 className="w-3.5 h-3.5" />
                  Keep Pending
                </button>
                <button
                  type="button"
                  disabled={decisionBusy}
                  onClick={() => void handleDecision('declined')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#e6b3b0] text-[#9b2c2c] hover:bg-[#fdeceb] text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Mark Unavailable
                </button>
              </div>
            </div>
          )}

          {/* Workflow Controls */}
          <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4 space-y-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#6a526e]">
              Update Progress & Assignment
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                  Work status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as WorkStatus)}
                  className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm bg-white"
                >
                  <option value="not_started">Not started</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                  Assigned editor
                </label>
                {isAdmin ? (
                  <div className="space-y-1">
                    <select
                      value={editor}
                      onChange={(e) => setEditor(e.target.value)}
                      className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Unassigned</option>
                      {settings.editors.map((ed) => (
                        <option key={ed} value={ed}>
                          {ed}
                        </option>
                      ))}
                    </select>
                    {booking.assigned_editor && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#756478]">
                        <AssignmentStatusBadge status={booking.assignment_status} />
                        {booking.assignment_note && (
                          <span>&ldquo;{booking.assignment_note}&rdquo;</span>
                        )}
                      </div>
                    )}
                    {editor.trim().toLowerCase() !==
                      booking.assigned_editor.trim().toLowerCase() &&
                      editor.trim() !== '' && (
                        <div className="text-[11px] text-[#8a610a]">
                          Saving will ask {editor} to accept this project.
                        </div>
                      )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#ebe4ed] bg-[#faf7fb] px-3 py-2 text-sm font-semibold text-[#362038] flex items-center justify-between gap-2">
                    <span>{booking.assigned_editor || 'Unassigned'}</span>
                    {booking.assigned_editor && (
                      <AssignmentStatusBadge status={booking.assignment_status} />
                    )}
                  </div>
                )}
              </div>
            </div>

            {isAdmin && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#f2edf4]">
                <div>
                  <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                    Amount due (₱)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={amountDue}
                    onChange={(e) => setAmountDue(e.target.value)}
                    className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                    Amount paid (₱)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex flex-col justify-between">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#3b293e] cursor-pointer mt-1">
                    <input
                      type="checkbox"
                      checked={paid}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setPaid(checked);
                        if (checked && Number(amountPaid) === 0) {
                          setAmountPaid(amountDue);
                        }
                      }}
                      className="w-4 h-4 accent-[#6d4674]"
                    />
                    Paid
                  </label>
                  <div className="text-xs text-[#6a526e] font-semibold">
                    {settings.commission_rate}% Share: {formatPHP(commission)}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Internal staff notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes for editors (not shown to clients)"
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              {isAdmin && onDelete ? (
                confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onDelete(booking.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#c53030] text-white text-xs font-semibold cursor-pointer"
                    >
                      Yes, delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-1.5 text-xs text-[#6d5b71] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9e3636] hover:bg-[#fdeceb] px-2.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                )
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6d4674] hover:bg-[#5a3960] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-4 h-4" />
                    Saved!
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving…' : 'Save Changes'}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Add-ons selected */}
          {booking.selected_addons.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#6a526e]">
                Selected Add-ons
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {booking.selected_addons.map((key) => (
                  <span
                    key={key}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#f3ecf5] text-[#4e3352] border border-[#e3d5e7]"
                  >
                    {getAddonLabel(key, booking.event_type)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Client Order Form Details */}
          <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#6a526e]">
                Client Order Form Details
              </h4>
              <button
                type="button"
                onClick={handleCopyAllDetails}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f3ecf5] hover:bg-[#e7dceb] text-[#4d2f52] text-xs font-semibold cursor-pointer"
              >
                {copiedKey === '__all__' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied all
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy all
                  </>
                )}
              </button>
            </div>

            {!booking.form_completed &&
            Object.keys(booking.form_data).filter((k) => booking.form_data[k]?.trim())
              .length === 0 ? (
              <div className="text-xs text-[#847287] bg-[#faf7fb] border border-dashed border-[#dfd3e3] rounded-xl p-4 text-center">
                Client hasn&apos;t filled out their order form yet. Share Order ID{' '}
                <strong className="text-[#362038]">{booking.order_code}</strong> so they
                can complete it under the Client tab → Track / Edit Order.
              </div>
            ) : (
              sections.map((section) => {
                const filled = section.fields.filter(
                  (f) => booking.form_data[f.key]?.trim(),
                );
                if (filled.length === 0) return null;
                return (
                  <div key={section.id} className="space-y-2 border-t border-[#f2edf4] pt-3 first:border-t-0 first:pt-0">
                    <div className="text-xs font-bold text-[#362038]">
                      {section.title}
                    </div>
                    <div className="space-y-2">
                      {filled.map((field) => {
                        const value = booking.form_data[field.key];
                        return (
                          <div
                            key={field.key}
                            className="group flex items-start justify-between gap-2 bg-[#faf8fb] rounded-xl px-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-medium text-[#7c6a80]">
                                {field.label}
                              </div>
                              <div className="text-xs text-[#2b1f2d] whitespace-pre-wrap mt-0.5">
                                {value}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy(field.key, value)}
                              title="Copy text"
                              className="p-1 rounded-md text-[#8e7b93] hover:text-[#362038] hover:bg-[#eee6f0] shrink-0 cursor-pointer"
                            >
                              {copiedKey === field.key ? (
                                <Check className="w-3.5 h-3.5 text-[#26733b]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Uploaded Reference Files */}
          <div className="bg-white rounded-2xl border border-[#ebe4ed] p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#6a526e]">
              Photos & Design References ({booking.reference_files.length})
            </h4>
            {booking.reference_files.length === 0 ? (
              <div className="text-xs text-[#85728a]">No files uploaded yet.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {booking.reference_files.map((file) => {
                  const isImg = file.type?.startsWith('image/');
                  return (
                    <a
                      key={file.path}
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 p-2 rounded-xl border border-[#ebe4ed] hover:border-[#6d4674] bg-[#fcfafd] transition-colors"
                    >
                      {isImg ? (
                        <img
                          src={file.url}
                          alt={file.name}
                          className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[#e3d9e6]"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-[#efe6f2] text-[#6d4674] flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#2b1f2d] truncate">
                          {file.name}
                        </div>
                        <div className="text-[11px] text-[#847287]">
                          {formatBytes(file.size)}
                        </div>
                      </div>
                      <Download className="w-4 h-4 text-[#7c6a80] shrink-0" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
