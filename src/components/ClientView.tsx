import { useEffect, useState, type FormEvent } from 'react';
import {
  Baby,
  Ban,
  Cake,
  CalendarHeart,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  Crown,
  Heart,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  AddonKey,
  Booking,
  CalendarAvailability,
  EventType,
  NewBookingInput,
  ReferenceFile,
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
import { formatDate, formatPHP, statusLabel, todayISO } from '../lib/format';
import {
  fetchBookingByOrderCode,
  getRecentOrderCode,
  setRecentOrderCode,
  submitClientOrderForm,
} from '../lib/api';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { BookingStatusBadge } from './Badges';
import { OrderFormFields } from './OrderFormFields';

interface ClientViewProps {
  settings: StudioSettings;
  availability: CalendarAvailability;
  onCreateBooking: (input: NewBookingInput) => Promise<Booking>;
}

const EVENT_ICONS: Record<EventType, typeof Heart> = {
  wedding: Heart,
  debut: Crown,
  birthday_7th: Cake,
  christening: Sparkles,
  baby_shower: Baby,
  save_the_date: CalendarHeart,
};

export function ClientView({
  settings,
  availability,
  onCreateBooking,
}: ClientViewProps) {
  const [mode, setMode] = useState<'book' | 'track'>('book');
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 booking state
  const [eventType, setEventType] = useState<EventType>('wedding');
  const [service, setService] = useState<ServiceType>('website');
  const [selectedAddons, setSelectedAddons] = useState<AddonKey[]>([]);
  const [clientName, setClientName] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [platform, setPlatform] = useState(settings.platforms[0] ?? 'FB Page');
  const [frontName, setFrontName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [theme, setTheme] = useState('');
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Confirmed / Active order for Step 2 & 3
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Order form draft state (Step 3)
  const [draftFrontName, setDraftFrontName] = useState('');
  const [draftEventDate, setDraftEventDate] = useState<string | null>(null);
  const [draftTheme, setDraftTheme] = useState('');
  const [draftFormData, setDraftFormData] = useState<Record<string, string>>({});
  const [draftFiles, setDraftFiles] = useState<ReferenceFile[]>([]);
  const [savingForm, setSavingForm] = useState(false);
  const [formBanner, setFormBanner] = useState<string | null>(null);

  // Track order state
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [trackedBooking, setTrackedBooking] = useState<Booking | null>(null);
  const [recentOrderCode, setRecentCodeState] = useState<string | null>(null);

  useEffect(() => {
    setRecentCodeState(getRecentOrderCode());
  }, []);

  // Sync URL ?order=KD-xxxx support for shareable order links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('order');
    if (code) {
      setMode('track');
      setLookupCode(code);
      void runLookup(code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const catalog = EVENT_CATALOG[eventType];
  const orderTotal = calculateOrderTotal(service, selectedAddons, settings);

  const loadIntoOrderForm = (booking: Booking) => {
    setActiveBooking(booking);
    setDraftFrontName(booking.front_name);
    setDraftEventDate(booking.event_date);
    setDraftTheme(booking.theme);
    setDraftFormData(booking.form_data ?? {});
    setDraftFiles(booking.reference_files ?? []);
    setFormBanner(null);
  };

  const handleSelectEvent = (next: EventType) => {
    setEventType(next);
    const nextCat = EVENT_CATALOG[next];
    if (!nextCat.availableServices.includes(service)) {
      setService(nextCat.availableServices[0]);
    }
    setSelectedAddons((prev) => prev.filter((a) => nextCat.addons.includes(a)));
  };

  const toggleAddon = (key: AddonKey) => {
    setSelectedAddons((prev) =>
      prev.includes(key) ? prev.filter((a) => a !== key) : [...prev, key],
    );
  };

  const handleConfirmBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setBookingError('Please enter your full name so we can reserve your slot.');
      return;
    }
    setBookingError(null);
    setSubmittingBooking(true);
    try {
      const created = await onCreateBooking({
        client_name: clientName,
        client_contact: clientContact,
        booked_date: todayISO(),
        event_type: eventType,
        service_availed: service,
        front_name: frontName,
        event_date: eventDate || null,
        theme,
        platform,
        selected_addons: selectedAddons,
        amount_due: orderTotal,
      });
      setRecentOrderCode(created.order_code);
      setRecentCodeState(created.order_code);
      loadIntoOrderForm(created);
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.',
      );
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleSaveOrderForm = async (markCompleted: boolean) => {
    if (!activeBooking) return;
    setSavingForm(true);
    setFormBanner(null);
    try {
      const updated = await submitClientOrderForm(activeBooking.order_code, {
        front_name: draftFrontName.trim(),
        event_date: draftEventDate,
        theme: draftTheme.trim(),
        form_data: draftFormData,
        reference_files: draftFiles,
        mark_completed: markCompleted,
      });
      setActiveBooking(updated);
      setTrackedBooking(updated);
      setFormBanner(
        markCompleted
          ? 'Your order form has been submitted! Our team will start working on your invitation once payment is confirmed.'
          : 'Progress saved! You can return anytime using your Order ID.',
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormBanner(
        err instanceof Error ? `Error: ${err.message}` : 'Could not save your form.',
      );
    } finally {
      setSavingForm(false);
    }
  };

  const runLookup = async (code: string) => {
    if (!code.trim()) return;
    setLookupLoading(true);
    setLookupError(null);
    try {
      const found = await fetchBookingByOrderCode(code);
      if (!found) {
        setTrackedBooking(null);
        setLookupError(
          `We couldn't find an order with ID "${code.trim().toUpperCase()}". Please double-check the code.`,
        );
      } else {
        setTrackedBooking(found);
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCopyOrderCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const startAnotherBooking = () => {
    setActiveBooking(null);
    setStep(1);
    setClientName('');
    setClientContact('');
    setFrontName('');
    setEventDate('');
    setTheme('');
    setSelectedAddons([]);
    setFormBanner(null);
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 pb-16 pt-4 space-y-5">
      {/* Clean Client sub-switch */}
      <div className="flex items-center justify-center">
        <div className="inline-flex bg-[#f1ebf3] p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setMode('book')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              mode === 'book'
                ? 'bg-white text-[#362038] shadow-xs'
                : 'text-[#6c5c70] hover:text-[#362038]'
            }`}
          >
            Book an Invitation
          </button>
          <button
            type="button"
            onClick={() => setMode('track')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              mode === 'track'
                ? 'bg-white text-[#362038] shadow-xs'
                : 'text-[#6c5c70] hover:text-[#362038]'
            }`}
          >
            Track / Edit Order
          </button>
        </div>
      </div>

      {mode === 'book' && (
        <>
          {/* Soft Lavender Hero matching Image 1 */}
          <div className="rounded-2xl bg-[#f1e9f4] border border-[#e6d9eb] px-5 sm:px-8 py-6 sm:py-7">
            <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#6f4b75]">
              Your celebration starts here
            </div>
            <h1 className="text-2xl sm:text-[28px] font-bold text-[#2b1f2d] tracking-tight mt-1.5">
              Let&apos;s create something beautiful.
            </h1>
            <p className="text-sm text-[#604c63] mt-1">
              Book your invitation and tell us about your special day.
            </p>
          </div>

          {/* 3-Step Stepper matching Image 1 */}
          <div className="flex items-center justify-between gap-2 px-2 sm:px-6 py-1">
            {[
              { n: 1 as const, label: 'Booking' },
              { n: 2 as const, label: 'Confirmation' },
              { n: 3 as const, label: 'Order form' },
            ].map((item, idx) => {
              const active = step >= item.n;
              const current = step === item.n;
              return (
                <div key={item.n} className="flex items-center gap-2 flex-1 last:flex-none">
                  <button
                    type="button"
                    disabled={item.n > 1 && !activeBooking}
                    onClick={() => {
                      if (item.n === 1 || activeBooking) setStep(item.n);
                    }}
                    className="flex flex-col items-center gap-1 disabled:opacity-55 cursor-pointer disabled:cursor-default"
                  >
                    <span
                      className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center transition-colors ${
                        active
                          ? 'bg-[#6d4674] text-white shadow-xs'
                          : 'bg-[#eee8f0] text-[#7c6a80]'
                      } ${current ? 'ring-4 ring-[#6d4674]/15' : ''}`}
                    >
                      {step > item.n ? <Check className="w-4 h-4" /> : item.n}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        active ? 'text-[#362038]' : 'text-[#87758c]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                  {idx < 2 && (
                    <div className="flex-1 flex items-center justify-center px-1">
                      <ChevronRight className="w-4 h-4 text-[#c2b5c6]" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* STEP 1: BOOKING */}
          {step === 1 && (
            <form onSubmit={handleConfirmBooking} className="space-y-5">
              {/* Event Type Picker */}
              <section className="bg-white rounded-2xl border border-[#ebe4ed] p-4 sm:p-6 shadow-xs space-y-3.5">
                <div>
                  <h2 className="text-base font-bold text-[#2b1f2d]">
                    1. Choose your celebration
                  </h2>
                  <p className="text-xs text-[#756478]">
                    We&apos;ll automatically show the right order form after you book.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {EVENT_LIST.map((ev) => {
                    const Icon = EVENT_ICONS[ev.id];
                    const selected = eventType === ev.id;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => handleSelectEvent(ev.id)}
                        className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#f6eef9] border-[#6d4674] ring-2 ring-[#6d4674]/15'
                            : 'bg-[#fcfafd] border-[#ebe4ed] hover:border-[#cbb6d1]'
                        }`}
                      >
                        <Icon
                          className={`w-5 h-5 mb-2 ${
                            selected ? 'text-[#6d4674]' : 'text-[#907b96]'
                          }`}
                        />
                        <div className="text-xs sm:text-sm font-bold text-[#2b1f2d]">
                          {ev.shortLabel}
                        </div>
                        <div className="text-[11px] text-[#7c6a80] mt-0.5 line-clamp-2">
                          {ev.tagline}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Package Picker */}
              <section className="bg-white rounded-2xl border border-[#ebe4ed] p-4 sm:p-6 shadow-xs space-y-3.5">
                <div>
                  <h2 className="text-base font-bold text-[#2b1f2d]">
                    2. Pick your package
                  </h2>
                  <p className="text-xs text-[#756478]">
                    Included with {catalog.shortLabel}: {catalog.inclusions.join(' • ')}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {catalog.availableServices.map((sv) => {
                    const info = SERVICE_CATALOG[sv];
                    const selected = service === sv;
                    return (
                      <button
                        key={sv}
                        type="button"
                        onClick={() => setService(sv)}
                        className={`text-left rounded-xl p-4 border transition-all cursor-pointer flex flex-col justify-between ${
                          selected
                            ? 'bg-[#f6eef9] border-[#6d4674] ring-2 ring-[#6d4674]/15'
                            : 'bg-[#fcfafd] border-[#ebe4ed] hover:border-[#cbb6d1]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold text-[#2b1f2d]">
                            {info.label}
                          </div>
                          <div className="text-xs text-[#7c6a80] mt-1">
                            {info.description}
                          </div>
                        </div>
                        <div className="text-lg font-extrabold text-[#5a3560] mt-3">
                          {formatPHP(settings.package_prices[sv] ?? 0)}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Optional Add-ons */}
                <div className="pt-3 border-t border-[#f2edf4] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6a526e]">
                      Optional Add-ons
                    </span>
                    <span className="text-[11px] text-[#85728a]">
                      Not included in base package
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {catalog.addons.map((key) => {
                      const checked = selectedAddons.includes(key);
                      const price = settings.addon_prices[key] ?? 0;
                      return (
                        <label
                          key={key}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#f6eef9] border-[#6d4674] text-[#2f1d32]'
                              : 'bg-white border-[#ebe4ed] text-[#4e3c52] hover:bg-[#faf7fb]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAddon(key)}
                              className="w-4 h-4 accent-[#6d4674] rounded"
                            />
                            <span className="font-medium">
                              {getAddonLabel(key, eventType)}
                            </span>
                          </span>
                          <span className="font-bold text-[#6d4674] shrink-0">
                            +{formatPHP(price)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Contact / Basic Booking Details */}
              <section className="bg-white rounded-2xl border border-[#ebe4ed] p-4 sm:p-6 shadow-xs space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#2b1f2d]">
                    3. Your booking details
                  </h2>
                  <p className="text-xs text-[#756478]">
                    Just the basics to reserve your spot and generate your Order ID.
                  </p>
                </div>

                {bookingError && (
                  <div className="text-xs text-[#9e2828] bg-[#fdeceb] border border-[#f5c7c4] rounded-xl px-3.5 py-2.5">
                    {bookingError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4e3c52] mb-1.5">
                      Your full name *
                    </label>
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="e.g. Ms. Sophia Reyes"
                      className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4e3c52] mb-1.5">
                      FB name / mobile number
                    </label>
                    <input
                      type="text"
                      value={clientContact}
                      onChange={(e) => setClientContact(e.target.value)}
                      placeholder="So we can reach you easily"
                      className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#4e3c52] mb-1.5">
                      {catalog.frontNameLabel}
                    </label>
                    <input
                      type="text"
                      value={frontName}
                      onChange={(e) => setFrontName(e.target.value)}
                      placeholder={catalog.frontNamePlaceholder}
                      className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="block text-xs font-semibold text-[#4e3c52]">
                      {catalog.dateLabel} — check availability (optional)
                    </label>
                    <AvailabilityCalendar
                      selectedDate={eventDate}
                      availability={availability}
                      onSelectDate={setEventDate}
                    />
                    <p className="text-[11px] text-[#7c6a80]">
                      After you submit, our admin will confirm your date right away.
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#4e3c52] mb-1.5">
                      {catalog.themeLabel} (optional)
                    </label>
                    <input
                      type="text"
                      list="client-theme-list"
                      value={theme}
                      onChange={(e) => setTheme(e.target.value)}
                      placeholder="e.g. Whimsical Garden"
                      className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
                    />
                    <datalist id="client-theme-list">
                      {THEME_SUGGESTIONS.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#4e3c52] mb-1.5">
                      Where did you find us?
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {settings.platforms.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPlatform(p)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                            platform === p
                              ? 'bg-[#362038] text-white border-[#362038]'
                              : 'bg-[#faf7fb] text-[#58455c] border-[#e2d8e6] hover:border-[#6d4674]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Sticky-style Total & CTA */}
              <div className="bg-[#362038] text-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#d8c4db]">
                    Estimated Total
                  </div>
                  <div className="text-2xl font-extrabold">{formatPHP(orderTotal)}</div>
                  <div className="text-xs text-[#d8c4db] mt-0.5">
                    {SERVICE_CATALOG[service].shortLabel}
                    {selectedAddons.length > 0
                      ? ` + ${selectedAddons.length} add-on${selectedAddons.length > 1 ? 's' : ''}`
                      : ''}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submittingBooking}
                  className="px-6 py-3 rounded-xl bg-white text-[#362038] hover:bg-[#f2ebf4] font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {submittingBooking ? 'Sending Request…' : 'Request Booking'}
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: CONFIRMATION */}
          {step === 2 && activeBooking && (
            <div className="space-y-4">
              {/* Status-aware confirmation banner */}
              <div
                className={`rounded-2xl border p-5 flex items-start justify-between gap-3 ${
                  activeBooking.booking_status === 'confirmed'
                    ? 'bg-[#eaf5ec] border-[#c8e6cf]'
                    : activeBooking.booking_status === 'declined'
                      ? 'bg-[#fdeceb] border-[#f4c7c4]'
                      : 'bg-[#fef8e6] border-[#f3dfa2]'
                }`}
              >
                <div className="flex items-start gap-3">
                  {activeBooking.booking_status === 'confirmed' ? (
                    <CheckCircle2 className="w-6 h-6 text-[#246e38] shrink-0 mt-0.5" />
                  ) : activeBooking.booking_status === 'declined' ? (
                    <Ban className="w-6 h-6 text-[#9b2c2c] shrink-0 mt-0.5" />
                  ) : (
                    <Clock3 className="w-6 h-6 text-[#9a6b0a] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div
                      className={`text-base font-bold ${
                        activeBooking.booking_status === 'confirmed'
                          ? 'text-[#1e5c2f]'
                          : activeBooking.booking_status === 'declined'
                            ? 'text-[#8c2323]'
                            : 'text-[#7a5406]'
                      }`}
                    >
                      {activeBooking.booking_status === 'confirmed'
                        ? 'Booking confirmed!'
                        : activeBooking.booking_status === 'declined'
                          ? 'Selected date is unavailable'
                          : 'Booking request received!'}
                    </div>
                    <div
                      className={`text-sm mt-0.5 ${
                        activeBooking.booking_status === 'confirmed'
                          ? 'text-[#2d6d3f]'
                          : activeBooking.booking_status === 'declined'
                            ? 'text-[#9b2c2c]'
                            : 'text-[#8a610a]'
                      }`}
                    >
                      Order ID:{' '}
                      <strong className="tracking-wide font-extrabold">
                        {activeBooking.order_code}
                      </strong>
                      {activeBooking.booking_status === 'pending' &&
                        ' · Awaiting admin confirmation'}
                    </div>
                    {activeBooking.availability_note && (
                      <div className="text-xs mt-1.5 font-medium text-[#4e3c52]">
                        Note from studio: {activeBooking.availability_note}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyOrderCode(activeBooking.order_code)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-black/10 text-[#362038] text-xs font-semibold hover:bg-[#faf7fb] cursor-pointer shrink-0"
                >
                  {copiedId ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy ID
                    </>
                  )}
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-[#ebe4ed] p-5 sm:p-6 space-y-4 shadow-xs">
                <h2 className="text-base font-bold text-[#2b1f2d]">
                  Booking Summary
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 text-sm">
                  <div>
                    <div className="text-xs text-[#85728a]">Client</div>
                    <div className="font-semibold">{activeBooking.client_name}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#85728a]">Event</div>
                    <div className="font-semibold">
                      {EVENT_CATALOG[activeBooking.event_type].shortLabel}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#85728a]">Package</div>
                    <div className="font-semibold">
                      {SERVICE_CATALOG[activeBooking.service_availed].shortLabel}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#85728a]">Front name</div>
                    <div className="font-semibold">
                      {activeBooking.front_name || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#85728a]">Event date</div>
                    <div className="font-semibold">
                      {formatDate(activeBooking.event_date)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#85728a]">Total amount</div>
                    <div className="font-extrabold text-[#6d4674]">
                      {formatPHP(activeBooking.amount_due)}
                    </div>
                  </div>
                </div>

                {settings.contact_note && (
                  <div className="rounded-xl bg-[#faf6fc] border border-[#e7dceb] px-4 py-3 text-xs sm:text-sm text-[#4e3352]">
                    {settings.contact_note}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(3);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="flex-1 py-3 px-5 rounded-xl bg-[#6d4674] hover:bg-[#5a3960] text-white font-bold text-sm transition-colors cursor-pointer"
                  >
                    Fill Out Order Form Now
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('track');
                      setLookupCode(activeBooking.order_code);
                      setTrackedBooking(activeBooking);
                    }}
                    className="py-3 px-5 rounded-xl border border-[#ded3e2] hover:bg-[#faf7fb] text-[#4e3c52] font-semibold text-sm transition-colors cursor-pointer"
                  >
                    I&apos;ll Fill It Out Later
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: ORDER FORM */}
          {step === 3 && activeBooking && (
            <div className="space-y-4">
              {/* Status-aware confirmation bar */}
              <div
                className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-2 ${
                  activeBooking.booking_status === 'confirmed'
                    ? 'bg-[#eaf5ec] border-[#c8e6cf]'
                    : activeBooking.booking_status === 'declined'
                      ? 'bg-[#fdeceb] border-[#f4c7c4]'
                      : 'bg-[#fef8e6] border-[#f3dfa2]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {activeBooking.booking_status === 'confirmed' ? (
                    <CheckCircle2 className="w-5 h-5 text-[#246e38]" />
                  ) : activeBooking.booking_status === 'declined' ? (
                    <Ban className="w-5 h-5 text-[#9b2c2c]" />
                  ) : (
                    <Clock3 className="w-5 h-5 text-[#9a6b0a]" />
                  )}
                  <div>
                    <div
                      className={`text-sm font-bold ${
                        activeBooking.booking_status === 'confirmed'
                          ? 'text-[#1e5c2f]'
                          : activeBooking.booking_status === 'declined'
                            ? 'text-[#8c2323]'
                            : 'text-[#7a5406]'
                      }`}
                    >
                      {activeBooking.booking_status === 'confirmed'
                        ? 'Booking confirmed!'
                        : activeBooking.booking_status === 'declined'
                          ? 'Date unavailable — please message us'
                          : 'Awaiting admin confirmation'}
                    </div>
                    <div className="text-xs text-[#4e3c52]">
                      Order ID: <strong>{activeBooking.order_code}</strong>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyOrderCode(activeBooking.order_code)}
                  className="text-xs font-semibold text-[#362038] hover:underline cursor-pointer"
                >
                  {copiedId ? 'Copied!' : 'Copy ID'}
                </button>
              </div>

              {formBanner && (
                <div className="rounded-2xl bg-[#f3ecf5] border border-[#d9c5e0] px-4 py-3 text-sm font-medium text-[#3b2240] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>{formBanner}</span>
                  {activeBooking.form_completed && (
                    <button
                      type="button"
                      onClick={startAnotherBooking}
                      className="text-xs font-bold text-[#6d4674] underline cursor-pointer shrink-0"
                    >
                      New booking
                    </button>
                  )}
                </div>
              )}

              <OrderFormFields
                orderCode={activeBooking.order_code}
                eventType={activeBooking.event_type}
                selectedAddons={activeBooking.selected_addons}
                frontName={draftFrontName}
                eventDate={draftEventDate}
                theme={draftTheme}
                formData={draftFormData}
                referenceFiles={draftFiles}
                onMetaChange={(patch) => {
                  if (patch.front_name !== undefined) setDraftFrontName(patch.front_name);
                  if (patch.event_date !== undefined) setDraftEventDate(patch.event_date);
                  if (patch.theme !== undefined) setDraftTheme(patch.theme);
                }}
                onFormDataChange={setDraftFormData}
                onFilesChange={setDraftFiles}
              />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={savingForm}
                  onClick={() => handleSaveOrderForm(false)}
                  className="px-5 py-3 rounded-xl border border-[#d9cbe0] bg-white hover:bg-[#faf7fb] text-[#4e3c52] font-semibold text-sm cursor-pointer disabled:opacity-60"
                >
                  Save Progress
                </button>
                <button
                  type="button"
                  disabled={savingForm}
                  onClick={() => handleSaveOrderForm(true)}
                  className="px-6 py-3 rounded-xl bg-[#6d4674] hover:bg-[#5a3960] text-white font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {savingForm
                    ? 'Saving…'
                    : activeBooking.form_completed
                      ? 'Update Order Form'
                      : 'Submit Order Form'}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* TRACK / EDIT ORDER */}
      {mode === 'track' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#ebe4ed] p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#2b1f2d]">
                Track or Edit Your Order
              </h2>
              <p className="text-xs sm:text-sm text-[#746377] mt-0.5">
                Enter your Order ID to check status, finish your order form, or
                upload more reference photos.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runLookup(lookupCode);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#9a869e] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="e.g. KD-2027-0001"
                  className="w-full rounded-xl border border-[#ded3e2] pl-10 pr-3.5 py-2.5 text-sm uppercase tracking-wide focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-5 py-2.5 rounded-xl bg-[#6d4674] hover:bg-[#5a3960] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                {lookupLoading ? 'Checking…' : 'Find Order'}
              </button>
            </form>

            {recentOrderCode && !trackedBooking && (
              <div className="text-xs text-[#756478]">
                Your recent booking on this device:{' '}
                <button
                  type="button"
                  onClick={() => {
                    setLookupCode(recentOrderCode);
                    void runLookup(recentOrderCode);
                  }}
                  className="font-bold text-[#6d4674] underline cursor-pointer"
                >
                  {recentOrderCode}
                </button>
              </div>
            )}

            {lookupError && (
              <div className="text-xs text-[#9e2828] bg-[#fdeceb] border border-[#f5c7c4] rounded-xl px-3.5 py-2.5">
                {lookupError}
              </div>
            )}
          </div>

          {trackedBooking && (
            <div className="bg-white rounded-2xl border border-[#ebe4ed] p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#6d4674] tracking-wider">
                    {trackedBooking.order_code}
                  </div>
                  <h3 className="text-xl font-bold text-[#2b1f2d] mt-0.5">
                    {trackedBooking.front_name || trackedBooking.client_name}
                  </h3>
                  <p className="text-xs text-[#756478] mt-0.5">
                    {EVENT_CATALOG[trackedBooking.event_type].label} ·{' '}
                    {SERVICE_CATALOG[trackedBooking.service_availed].shortLabel}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <BookingStatusBadge status={trackedBooking.booking_status} />
                  <span
                    className={`px-3 py-0.5 rounded-full text-[11px] font-bold border ${
                      trackedBooking.paid
                        ? 'bg-[#eaf5ec] text-[#1f6a34] border-[#c5e5cd]'
                        : 'bg-[#fef6dc] text-[#8a610a] border-[#f4df9b]'
                    }`}
                  >
                    {trackedBooking.paid ? 'Paid' : 'Awaiting Payment'}
                  </span>
                </div>
              </div>

              {trackedBooking.booking_status === 'pending' && (
                <div className="rounded-xl bg-[#fef8e6] border border-[#f3dfa2] px-4 py-2.5 text-xs text-[#7a5406]">
                  <strong>Pending Admin Confirmation:</strong> We received your
                  booking request! Our admin will confirm your requested date shortly.
                  You can already fill out your order form below.
                </div>
              )}

              {trackedBooking.booking_status === 'declined' && (
                <div className="rounded-xl bg-[#fdeceb] border border-[#f4c7c4] px-4 py-2.5 text-xs text-[#8c2323]">
                  <strong>Date Unavailable:</strong>{' '}
                  {trackedBooking.availability_note ||
                    'Please message us on Facebook or Messenger so we can move you to an open date.'}
                </div>
              )}

              {trackedBooking.booking_status === 'confirmed' &&
                trackedBooking.availability_note && (
                  <div className="rounded-xl bg-[#eaf5ec] border border-[#c8e6cf] px-4 py-2.5 text-xs text-[#1e5c2f]">
                    <strong>Note from studio:</strong> {trackedBooking.availability_note}
                  </div>
                )}

              {/* Simple 4-step progress tracker */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  {
                    label:
                      trackedBooking.booking_status === 'confirmed'
                        ? 'Date Confirmed'
                        : trackedBooking.booking_status === 'declined'
                          ? 'Needs New Date'
                          : 'Awaiting Approval',
                    done: trackedBooking.booking_status === 'confirmed',
                  },
                  { label: 'Form Submitted', done: trackedBooking.form_completed },
                  {
                    label: 'In Progress',
                    done:
                      trackedBooking.status === 'in_progress' ||
                      trackedBooking.status === 'completed',
                  },
                  { label: 'Completed', done: trackedBooking.status === 'completed' },
                ].map((stage) => (
                  <div
                    key={stage.label}
                    className={`rounded-xl px-3 py-2.5 border text-center text-xs font-semibold ${
                      stage.done
                        ? 'bg-[#eaf5ec] text-[#1e5c2f] border-[#c8e6cf]'
                        : 'bg-[#faf8fb] text-[#958299] border-[#ebe4ed]'
                    }`}
                  >
                    {stage.done ? '✓ ' : ''}
                    {stage.label}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-[#f2edf4]">
                <div>
                  <div className="text-[#85728a]">Booked Date</div>
                  <div className="font-semibold mt-0.5">
                    {formatDate(trackedBooking.booked_date)}
                  </div>
                </div>
                <div>
                  <div className="text-[#85728a]">Event Date</div>
                  <div className="font-semibold mt-0.5">
                    {formatDate(trackedBooking.event_date)}
                  </div>
                </div>
                <div>
                  <div className="text-[#85728a]">Status</div>
                  <div className="font-semibold mt-0.5">
                    {statusLabel(trackedBooking.status)}
                  </div>
                </div>
                <div>
                  <div className="text-[#85728a]">Total Amount</div>
                  <div className="font-bold text-[#6d4674] mt-0.5">
                    {formatPHP(trackedBooking.amount_due)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  loadIntoOrderForm(trackedBooking);
                  setMode('book');
                  setStep(3);
                }}
                className="w-full py-3 rounded-xl bg-[#6d4674] hover:bg-[#5a3960] text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {trackedBooking.form_completed
                  ? 'View / Edit Order Form & Photos'
                  : 'Complete Your Order Form'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
