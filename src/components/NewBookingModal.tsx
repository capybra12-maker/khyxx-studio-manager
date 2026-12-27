import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  AddonKey,
  EventType,
  NewBookingInput,
  ServiceType,
  StudioSettings,
} from '../types';
import {
  calculateOrderTotal,
  EVENT_CATALOG,
  EVENT_LIST,
  getAddonLabel,
  SERVICE_CATALOG,
  THEME_SUGGESTIONS,
} from '../lib/catalog';
import { formatPHP, todayISO } from '../lib/format';

interface NewBookingModalProps {
  settings: StudioSettings;
  onClose: () => void;
  onCreate: (input: NewBookingInput) => Promise<void>;
}

export function NewBookingModal({
  settings,
  onClose,
  onCreate,
}: NewBookingModalProps) {
  const [clientName, setClientName] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [eventType, setEventType] = useState<EventType>('wedding');
  const [service, setService] = useState<ServiceType>('website');
  const [frontName, setFrontName] = useState('');
  const [bookedDate, setBookedDate] = useState(todayISO());
  const [eventDate, setEventDate] = useState('');
  const [theme, setTheme] = useState('');
  const [platform, setPlatform] = useState(settings.platforms[0] ?? 'FB Page');
  const [addons, setAddons] = useState<AddonKey[]>([]);
  const [paid, setPaid] = useState(false);
  const [amountPaid, setAmountPaid] = useState('');
  const [editor, setEditor] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const catalog = EVENT_CATALOG[eventType];
  const total = calculateOrderTotal(service, addons, settings);

  const handleEventChange = (next: EventType) => {
    setEventType(next);
    const nextCatalog = EVENT_CATALOG[next];
    if (!nextCatalog.availableServices.includes(service)) {
      setService(nextCatalog.availableServices[0]);
    }
    setAddons((prev) => prev.filter((a) => nextCatalog.addons.includes(a)));
  };

  const toggleAddon = (key: AddonKey) => {
    setAddons((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setError('Please enter the client name.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onCreate({
        client_name: clientName,
        client_contact: clientContact,
        booked_date: bookedDate,
        event_type: eventType,
        service_availed: service,
        front_name: frontName,
        event_date: eventDate || null,
        theme,
        platform,
        selected_addons: addons,
        amount_due: total,
        paid,
        amount_paid: paid ? Number(amountPaid || total) : Number(amountPaid || 0),
        assigned_editor: editor,
        staff_notes: notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save booking.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#231425]/45 backdrop-blur-xs">
      <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl border border-[#e6dce8] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f0eaf2] bg-[#faf7fb]">
          <div>
            <h3 className="text-base font-bold text-[#2b1f2d]">Add New Booking</h3>
            <p className="text-xs text-[#756478]">
              Quickly log a Messenger, TikTok, or walk-in booking.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#ece4ef] text-[#6d5b71] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto thin-scroll p-5 space-y-4">
          {error && (
            <div className="text-xs text-[#9e2828] bg-[#fdeceb] border border-[#f5c7c4] rounded-xl px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Client name *
              </label>
              <input
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Ms. Ana Cruz"
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Contact (FB / phone)
              </label>
              <input
                value={clientContact}
                onChange={(e) => setClientContact(e.target.value)}
                placeholder="FB name or mobile"
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Event type
              </label>
              <select
                value={eventType}
                onChange={(e) => handleEventChange(e.target.value as EventType)}
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm bg-white"
              >
                {EVENT_LIST.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Service availed
              </label>
              <select
                value={service}
                onChange={(e) => setService(e.target.value as ServiceType)}
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm bg-white"
              >
                {catalog.availableServices.map((sv) => (
                  <option key={sv} value={sv}>
                    {SERVICE_CATALOG[sv].shortLabel} ({formatPHP(settings.package_prices[sv])})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Front name
              </label>
              <input
                value={frontName}
                onChange={(e) => setFrontName(e.target.value)}
                placeholder={catalog.frontNamePlaceholder}
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Theme
              </label>
              <input
                list="modal-themes"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="e.g. Sage, Burgundy"
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
              />
              <datalist id="modal-themes">
                {THEME_SUGGESTIONS.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Booked date
              </label>
              <input
                type="date"
                value={bookedDate}
                onChange={(e) => setBookedDate(e.target.value)}
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Event date
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm bg-white"
              >
                {settings.platforms.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                Assign editor
              </label>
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
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4e3c52] mb-1.5">
              Optional add-ons
            </label>
            <div className="flex flex-wrap gap-1.5">
              {catalog.addons.map((key) => {
                const active = addons.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleAddon(key)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#6d4674] text-white border-[#6d4674]'
                        : 'bg-[#faf7fb] text-[#4e3c52] border-[#e2d8e6] hover:border-[#6d4674]'
                    }`}
                  >
                    {getAddonLabel(key, eventType)} +{formatPHP(settings.addon_prices[key] ?? 0)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end bg-[#faf6fc] border border-[#e7dceb] rounded-xl p-3.5">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#6b5470]">
                Amount Due
              </div>
              <div className="text-lg font-bold text-[#362038]">
                {formatPHP(total)}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-[#3b293e] cursor-pointer pb-1">
              <input
                type="checkbox"
                checked={paid}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setPaid(checked);
                  if (checked && !amountPaid) setAmountPaid(String(total));
                }}
                className="w-4 h-4 accent-[#6d4674] rounded"
              />
              Mark as Paid
            </label>
            <div>
              <label className="block text-[11px] font-semibold text-[#6b5470] mb-1">
                Amount paid (₱)
              </label>
              <input
                type="number"
                min="0"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-[#d9cbe0] bg-white px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
              Internal notes (optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Rush deadline, design requests, GCash reference..."
              className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-[#5b4860] hover:bg-[#f1ebf3] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#6d4674] hover:bg-[#5a3960] text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving…' : 'Create Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
