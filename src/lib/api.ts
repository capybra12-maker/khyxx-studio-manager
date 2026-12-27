import type {
  AssignmentStatus,
  BlockedDate,
  Booking,
  BookingApproval,
  BookingUpdateInput,
  CalendarAvailability,
  DaySlotCount,
  NewBookingInput,
  ReferenceFile,
  StaffSession,
  StudioSettings,
} from '../types';
import { DEFAULT_SETTINGS } from './catalog';
import { todayISO } from './format';
import { isSupabaseConfigured, STORAGE_BUCKET, supabase } from './supabase';

const LOCAL_BOOKINGS_KEY = 'khyxx_sm_bookings_v1';
const LOCAL_SETTINGS_KEY = 'khyxx_sm_settings_v1';
const LOCAL_BLOCKED_DATES_KEY = 'khyxx_sm_blocked_dates_v1';
const RECENT_ORDER_KEY = 'khyxx_sm_recent_order_code';

export function getRecentOrderCode(): string | null {
  try {
    return localStorage.getItem(RECENT_ORDER_KEY);
  } catch {
    return null;
  }
}

export function setRecentOrderCode(code: string): void {
  try {
    localStorage.setItem(RECENT_ORDER_KEY, code);
  } catch {
    // ignore storage errors
  }
}

function getDemoBookings(): Booking[] {
  const now = new Date().toISOString();
  const plusDays = (d: number) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + d);
    return dt.toISOString().slice(0, 10);
  };
  return [
    {
      id: 1,
      order_code: 'KD-2027-0001',
      client_name: 'Ms. Sophia Reyes',
      client_contact: 'FB: Sophia Reyes',
      booked_date: plusDays(-12),
      event_type: 'wedding',
      service_availed: 'website',
      front_name: 'Elijah & Sophia',
      event_date: plusDays(112),
      theme: 'Whimsical Garden',
      platform: 'FB Page',
      form_completed: true,
      status: 'in_progress',
      booking_status: 'confirmed',
      availability_note: '',
      confirmed_at: now,
      selected_addons: ['music', 'rsvp_form', 'countdown'],
      amount_due: 1159,
      paid: true,
      amount_paid: 1159,
      assigned_editor: 'Shayra',
      assignment_status: 'pending',
      assignment_note: '',
      assignment_responded_at: null,
      form_data: {
        grooms_full_name: 'Elijah Marco Santos',
        brides_full_name: 'Sophia Claire Reyes',
        preferred_name_format: 'Elijah & Sophia',
        ceremony_time: '2:00 PM',
        ceremony_venue: 'St. Therese Garden Chapel',
        ceremony_address: 'Tagaytay City, Cavite',
        reception_venue: 'Fernwood Glass Pavilion',
        reception_address: 'Silang, Cavite',
        color_palette: 'Sage Green, Cream & Dusty Rose',
        guest_dress_code: 'Garden Formal — Pastel or Earth Tones',
        invitation_title: 'Together With Our Families',
        hashtag: '#ElijahAndSophia2027',
      },
      reference_files: [],
      staff_notes: 'Client wants watercolor botanical dividers.',
      created_at: now,
      updated_at: now,
    },
    {
      id: 2,
      order_code: 'KD-2027-0002',
      client_name: 'Ms. Chloe Navarro',
      client_contact: 'TikTok: @chloenavarro',
      booked_date: plusDays(-10),
      event_type: 'debut',
      service_availed: 'web_print',
      front_name: 'Chloe at 18',
      event_date: plusDays(45),
      theme: 'Dusty Blue',
      platform: 'TikTok',
      form_completed: true,
      status: 'completed',
      booking_status: 'confirmed',
      availability_note: '',
      confirmed_at: now,
      selected_addons: ['music', 'album', 'faqs'],
      amount_due: 1599,
      paid: true,
      amount_paid: 1599,
      assigned_editor: 'Milky',
      assignment_status: 'accepted',
      assignment_note: '',
      assignment_responded_at: now,
      form_data: {
        full_name: 'Chloe Mae Navarro',
        preferred_name_format: 'Chloe Mae',
        event_time: '5:30 PM',
        venue_name: 'Casa Bella Grand Ballroom',
        venue_address: 'Quezon City, Metro Manila',
        color_palette: 'Dusty Blue, Silver & White',
      },
      reference_files: [],
      staff_notes: 'Sent final web link and print-ready PDF.',
      created_at: now,
      updated_at: now,
    },
    {
      id: 3,
      order_code: 'KD-2027-0003',
      client_name: 'Ms. Hannah Mendoza',
      client_contact: 'FB: Hannah Mendoza',
      booked_date: plusDays(-4),
      event_type: 'wedding',
      service_availed: 'website',
      front_name: 'Miguel & Hannah',
      event_date: plusDays(88),
      theme: 'Sage',
      platform: 'FB Page',
      form_completed: false,
      status: 'not_started',
      booking_status: 'pending',
      availability_note: '',
      confirmed_at: null,
      selected_addons: ['map_links'],
      amount_due: 959,
      paid: false,
      amount_paid: 0,
      assigned_editor: '',
      assignment_status: 'pending',
      assignment_note: '',
      assignment_responded_at: null,
      form_data: {},
      reference_files: [],
      staff_notes: 'Waiting for client to finish the order form.',
      created_at: now,
      updated_at: now,
    },
  ];
}

function readLocalBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
    if (!raw) {
      const seeded = getDemoBookings();
      localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as Booking[];
  } catch {
    return getDemoBookings();
  }
}

function writeLocalBookings(items: Booking[]): void {
  try {
    localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

function readLocalSettings(): StudioSettings {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<StudioSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function readLocalBlockedDates(): BlockedDate[] {
  try {
    const raw = localStorage.getItem(LOCAL_BLOCKED_DATES_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as BlockedDate[];
  } catch {
    return [];
  }
}

function writeLocalBlockedDates(items: BlockedDate[]): void {
  try {
    localStorage.setItem(LOCAL_BLOCKED_DATES_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

function isMissingSchemaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  const msg = String(e.message ?? '').toLowerCase();
  return (
    e.code === '42703' ||
    e.code === '42883' ||
    e.code === '42P01' ||
    e.code === 'PGRST202' ||
    e.code === 'PGRST204' ||
    e.code === 'PGRST205' ||
    msg.includes('could not find the function') ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

function normalizeBooking(row: Record<string, unknown>): Booking {
  const rawApproval = String(row.booking_status ?? 'confirmed');
  const booking_status: BookingApproval =
    rawApproval === 'pending' || rawApproval === 'declined' ? rawApproval : 'confirmed';
  const rawAssign = String(row.assignment_status ?? 'accepted');
  const assignment_status: AssignmentStatus =
    rawAssign === 'pending' || rawAssign === 'declined' ? rawAssign : 'accepted';
  return {
    id: Number(row.id),
    order_code: String(row.order_code ?? ''),
    client_name: String(row.client_name ?? ''),
    client_contact: String(row.client_contact ?? ''),
    booked_date: String(row.booked_date ?? todayISO()),
    event_type: row.event_type as Booking['event_type'],
    service_availed: row.service_availed as Booking['service_availed'],
    front_name: String(row.front_name ?? ''),
    event_date: row.event_date ? String(row.event_date) : null,
    theme: String(row.theme ?? ''),
    platform: String(row.platform ?? 'FB Page'),
    form_completed: Boolean(row.form_completed),
    status: (row.status as Booking['status']) ?? 'not_started',
    booking_status,
    availability_note: String(row.availability_note ?? ''),
    confirmed_at: row.confirmed_at ? String(row.confirmed_at) : null,
    selected_addons: Array.isArray(row.selected_addons)
      ? (row.selected_addons as Booking['selected_addons'])
      : [],
    amount_due: Number(row.amount_due ?? 0),
    paid: Boolean(row.paid),
    amount_paid: Number(row.amount_paid ?? 0),
    assigned_editor: String(row.assigned_editor ?? ''),
    assignment_status,
    assignment_note: String(row.assignment_note ?? ''),
    assignment_responded_at: row.assignment_responded_at
      ? String(row.assignment_responded_at)
      : null,
    form_data:
      row.form_data && typeof row.form_data === 'object'
        ? (row.form_data as Record<string, string>)
        : {},
    reference_files: Array.isArray(row.reference_files)
      ? (row.reference_files as ReferenceFile[])
      : [],
    staff_notes: String(row.staff_notes ?? ''),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function fetchSettings(): Promise<StudioSettings> {
  if (!isSupabaseConfigured || !supabase) {
    return readLocalSettings();
  }
  const { data, error } = await supabase
    .from('studio_settings')
    .select('*')
    .eq('id', 1)
    .single();
  if (error) throw error;
  return {
    ...DEFAULT_SETTINGS,
    ...data,
    commission_rate: Number(data.commission_rate ?? 40),
    max_bookings_per_day: Number(data.max_bookings_per_day ?? 3),
  };
}

export async function saveSettings(
  updates: Omit<StudioSettings, 'id' | 'updated_at'>,
): Promise<StudioSettings> {
  if (!isSupabaseConfigured || !supabase) {
    const next: StudioSettings = { ...updates, id: 1, updated_at: new Date().toISOString() };
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(next));
    return next;
  }
  const basePayload = {
    studio_name: updates.studio_name,
    studio_subtitle: updates.studio_subtitle,
    contact_note: updates.contact_note,
    commission_rate: updates.commission_rate,
    editors: updates.editors,
    platforms: updates.platforms,
    package_prices: updates.package_prices,
    addon_prices: updates.addon_prices,
  };
  let { data, error } = await supabase
    .from('studio_settings')
    .update({
      ...basePayload,
      max_bookings_per_day: updates.max_bookings_per_day,
    })
    .eq('id', 1)
    .select('*')
    .single();
  if (error && isMissingSchemaError(error)) {
    const retry = await supabase
      .from('studio_settings')
      .update(basePayload)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }
  if (error) throw error;
  return {
    ...DEFAULT_SETTINGS,
    ...data,
    commission_rate: Number(data.commission_rate ?? 40),
    max_bookings_per_day: Number(data.max_bookings_per_day ?? updates.max_bookings_per_day ?? 3),
  };
}

export async function fetchAvailability(): Promise<CalendarAvailability> {
  if (!isSupabaseConfigured || !supabase) {
    const settings = readLocalSettings();
    const list = readLocalBookings();
    const counts: Record<string, DaySlotCount> = {};
    list.forEach((b) => {
      if (!b.event_date || b.booking_status === 'declined') return;
      const cur = counts[b.event_date] ?? { pending: 0, confirmed: 0 };
      if (b.booking_status === 'pending') cur.pending += 1;
      else cur.confirmed += 1;
      counts[b.event_date] = cur;
    });
    return {
      max_per_day: Number(settings.max_bookings_per_day ?? 3),
      blocked_dates: readLocalBlockedDates(),
      counts,
      schemaReady: true,
    };
  }

  const { data, error } = await supabase.rpc('get_calendar_availability');
  if (error) {
    if (isMissingSchemaError(error)) {
      return {
        max_per_day: 3,
        blocked_dates: [],
        counts: {},
        schemaReady: false,
      };
    }
    throw error;
  }

  const payload = (data ?? {}) as {
    max_per_day?: number;
    blocked_dates?: BlockedDate[];
    counts?: Array<{ date: string; pending: number; confirmed: number }>;
  };
  const counts: Record<string, DaySlotCount> = {};
  (payload.counts ?? []).forEach((c) => {
    if (!c.date) return;
    counts[String(c.date)] = {
      pending: Number(c.pending ?? 0),
      confirmed: Number(c.confirmed ?? 0),
    };
  });

  return {
    max_per_day: Number(payload.max_per_day ?? 3),
    blocked_dates: Array.isArray(payload.blocked_dates)
      ? payload.blocked_dates.map((bd) => ({
          blocked_date: String(bd.blocked_date),
          reason: String(bd.reason || 'Unavailable'),
        }))
      : [],
    counts,
    schemaReady: true,
  };
}

export async function blockStudioDate(
  dateStr: string,
  reason: string,
): Promise<void> {
  const cleanReason = reason.trim() || 'Unavailable';
  if (!isSupabaseConfigured || !supabase) {
    const existing = readLocalBlockedDates().filter((d) => d.blocked_date !== dateStr);
    writeLocalBlockedDates(
      [...existing, { blocked_date: dateStr, reason: cleanReason }].sort((a, b) =>
        a.blocked_date.localeCompare(b.blocked_date),
      ),
    );
    return;
  }
  const { error } = await supabase
    .from('blocked_dates')
    .upsert({ blocked_date: dateStr, reason: cleanReason });
  if (error) {
    if (isMissingSchemaError(error)) {
      throw new Error(
        'Please run the new availability SQL migration in Supabase SQL Editor first.',
      );
    }
    throw error;
  }
}

export async function unblockStudioDate(dateStr: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    writeLocalBlockedDates(
      readLocalBlockedDates().filter((d) => d.blocked_date !== dateStr),
    );
    return;
  }
  const { error } = await supabase
    .from('blocked_dates')
    .delete()
    .eq('blocked_date', dateStr);
  if (error) {
    if (isMissingSchemaError(error)) {
      throw new Error(
        'Please run the new availability SQL migration in Supabase SQL Editor first.',
      );
    }
    throw error;
  }
}

export async function fetchBookings(): Promise<Booking[]> {
  if (!isSupabaseConfigured || !supabase) {
    return readLocalBookings().sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => normalizeBooking(row as Record<string, unknown>));
}

function deriveDisplayNameFromEmail(email: string): string {
  const localPart = email.split('@')[0]?.trim() ?? '';
  if (!localPart) return 'Editor';
  const cleaned = localPart.replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Editor';
  return cleaned
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

export async function fetchCurrentStaffSession(): Promise<StaffSession | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;

  const email = userData.user.email ?? '';
  const { data: roleRow } = await supabase
    .from('staff_roles')
    .select('role, display_name')
    .eq('user_id', userData.user.id)
    .maybeSingle();

  if (!roleRow) {
    return {
      userId: userData.user.id,
      email,
      role: 'employee',
      displayName: deriveDisplayNameFromEmail(email),
    };
  }
  return {
    userId: userData.user.id,
    email,
    role: roleRow.role === 'admin' ? 'admin' : 'employee',
    displayName: roleRow.display_name?.trim() || deriveDisplayNameFromEmail(email),
  };
}

export async function signInStaff(
  email: string,
  password: string,
): Promise<StaffSession> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured yet.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data.user) {
    throw new Error('Invalid email or password.');
  }

  const userEmail = data.user.email ?? email;
  const { data: roleRow } = await supabase
    .from('staff_roles')
    .select('role, display_name')
    .eq('user_id', data.user.id)
    .maybeSingle();

  if (!roleRow) {
    return {
      userId: data.user.id,
      email: userEmail,
      role: 'employee',
      displayName: deriveDisplayNameFromEmail(userEmail),
    };
  }

  return {
    userId: data.user.id,
    email: userEmail,
    role: roleRow.role === 'admin' ? 'admin' : 'employee',
    displayName: roleRow.display_name?.trim() || deriveDisplayNameFromEmail(userEmail),
  };
}

export async function signOutStaff(): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.auth.signOut();
}

export async function fetchBookingByOrderCode(orderCode: string): Promise<Booking | null> {
  const clean = orderCode.trim().toUpperCase();
  if (!clean) return null;

  if (!isSupabaseConfigured || !supabase) {
    return (
      readLocalBookings().find((b) => b.order_code.toUpperCase() === clean) ?? null
    );
  }
  const { data, error } = await supabase.rpc('get_booking_by_code', {
    p_order_code: clean,
  });
  if (error) throw error;
  return data ? normalizeBooking(data as Record<string, unknown>) : null;
}

export async function createClientBooking(input: NewBookingInput): Promise<Booking> {
  if (!isSupabaseConfigured || !supabase) {
    if (input.event_date) {
      const avail = await fetchAvailability();
      const blocked = avail.blocked_dates.find((d) => d.blocked_date === input.event_date);
      if (blocked) {
        throw new Error(
          `Sorry, ${input.event_date} is marked unavailable (${blocked.reason}). Please choose another date.`,
        );
      }
      const slot = avail.counts[input.event_date];
      const taken = (slot?.pending ?? 0) + (slot?.confirmed ?? 0);
      if (taken >= avail.max_per_day) {
        throw new Error(
          `Sorry, ${input.event_date} is already fully booked. Please choose another date.`,
        );
      }
    }
    return createBooking({
      ...input,
      booking_status: 'pending',
      availability_note: '',
    });
  }
  const { data, error } = await supabase.rpc('create_client_booking', {
    p_client_name: input.client_name.trim(),
    p_client_contact: input.client_contact.trim(),
    p_event_type: input.event_type,
    p_service_availed: input.service_availed,
    p_front_name: input.front_name.trim(),
    p_event_date: input.event_date || null,
    p_theme: input.theme.trim(),
    p_platform: input.platform || 'FB Page',
    p_selected_addons: input.selected_addons,
  });
  if (error) throw error;
  return normalizeBooking(data as Record<string, unknown>);
}

export async function submitClientOrderForm(
  orderCode: string,
  payload: {
    front_name: string;
    event_date: string | null;
    theme: string;
    form_data: Record<string, string>;
    reference_files: ReferenceFile[];
    mark_completed: boolean;
  },
): Promise<Booking> {
  if (!isSupabaseConfigured || !supabase) {
    const existing = readLocalBookings().find(
      (b) => b.order_code.toUpperCase() === orderCode.trim().toUpperCase(),
    );
    if (!existing) throw new Error('Order ID not found.');
    return updateBooking(existing.id, {
      front_name: payload.front_name,
      event_date: payload.event_date,
      theme: payload.theme,
      form_data: payload.form_data,
      reference_files: payload.reference_files,
      form_completed: payload.mark_completed ? true : existing.form_completed,
    });
  }
  const { data, error } = await supabase.rpc('submit_client_order_form', {
    p_order_code: orderCode.trim().toUpperCase(),
    p_front_name: payload.front_name,
    p_event_date: payload.event_date,
    p_theme: payload.theme,
    p_form_data: payload.form_data,
    p_reference_files: payload.reference_files,
    p_mark_completed: payload.mark_completed,
  });
  if (error) throw error;
  return normalizeBooking(data as Record<string, unknown>);
}

export async function createBooking(input: NewBookingInput): Promise<Booking> {
  if (!isSupabaseConfigured || !supabase) {
    const existing = readLocalBookings();
    const nextNum = existing.reduce((m, b) => Math.max(m, b.id), 0) + 1;
    const year = (input.event_date || input.booked_date || todayISO()).slice(0, 4);
    const now = new Date().toISOString();
    const created: Booking = {
      id: nextNum,
      order_code: `KD-${year}-${String(nextNum).padStart(4, '0')}`,
      client_name: input.client_name.trim(),
      client_contact: input.client_contact.trim(),
      booked_date: input.booked_date || todayISO(),
      event_type: input.event_type,
      service_availed: input.service_availed,
      front_name: input.front_name.trim(),
      event_date: input.event_date || null,
      theme: input.theme.trim(),
      platform: input.platform || 'FB Page',
      form_completed: false,
      status: 'not_started',
      booking_status: input.booking_status ?? 'confirmed',
      availability_note: input.availability_note ?? '',
      confirmed_at:
        (input.booking_status ?? 'confirmed') === 'confirmed' ? now : null,
      selected_addons: input.selected_addons,
      amount_due: input.amount_due,
      paid: Boolean(input.paid),
      amount_paid: Number(input.amount_paid ?? 0),
      assigned_editor: input.assigned_editor ?? '',
      assignment_status: 'pending',
      assignment_note: '',
      assignment_responded_at: null,
      form_data: {},
      reference_files: [],
      staff_notes: input.staff_notes ?? '',
      created_at: now,
      updated_at: now,
    };
    writeLocalBookings([created, ...existing]);
    return created;
  }

  const baseInsert = {
    order_code: '',
    client_name: input.client_name.trim(),
    client_contact: input.client_contact.trim(),
    booked_date: input.booked_date || todayISO(),
    event_type: input.event_type,
    service_availed: input.service_availed,
    front_name: input.front_name.trim(),
    event_date: input.event_date || null,
    theme: input.theme.trim(),
    platform: input.platform || 'FB Page',
    selected_addons: input.selected_addons,
    amount_due: input.amount_due,
    paid: Boolean(input.paid),
    amount_paid: Number(input.amount_paid ?? 0),
    assigned_editor: input.assigned_editor ?? '',
    staff_notes: input.staff_notes ?? '',
  };

  let { data, error } = await supabase
    .from('bookings')
    .insert({
      ...baseInsert,
      booking_status: input.booking_status ?? 'confirmed',
      confirmed_at:
        (input.booking_status ?? 'confirmed') === 'confirmed'
          ? new Date().toISOString()
          : null,
    })
    .select('*')
    .single();
  if (error && isMissingSchemaError(error)) {
    const retry = await supabase
      .from('bookings')
      .insert(baseInsert)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }
  if (error) throw error;
  return normalizeBooking(data as Record<string, unknown>);
}

export async function updateBooking(
  id: number,
  updates: BookingUpdateInput,
): Promise<Booking> {
  if (!isSupabaseConfigured || !supabase) {
    const list = readLocalBookings();
    const idx = list.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error('Booking not found.');
    const prev = list[idx];
    const editorChanged =
      updates.assigned_editor !== undefined &&
      updates.assigned_editor.trim().toLowerCase() !==
        prev.assigned_editor.trim().toLowerCase();
    const updated: Booking = {
      ...prev,
      ...updates,
      ...(editorChanged && updates.assignment_status === undefined
        ? {
            assignment_status: 'pending' as AssignmentStatus,
            assignment_note: '',
            assignment_responded_at: null,
          }
        : {}),
      updated_at: new Date().toISOString(),
    };
    const next = [...list];
    next[idx] = updated;
    writeLocalBookings(next);
    return updated;
  }

  let { data, error } = await supabase
    .from('bookings')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();
  if (error && isMissingSchemaError(error)) {
    const fallbackUpdates: Record<string, unknown> = { ...updates };
    const hadAssignment =
      'assignment_status' in fallbackUpdates ||
      'assignment_note' in fallbackUpdates ||
      'assignment_responded_at' in fallbackUpdates;
    delete fallbackUpdates.assignment_status;
    delete fallbackUpdates.assignment_note;
    delete fallbackUpdates.assignment_responded_at;
    const isAssignmentOnly = Object.keys(fallbackUpdates).length === 0;
    if (!isAssignmentOnly && hadAssignment) {
      const retry = await supabase
        .from('bookings')
        .update(fallbackUpdates)
        .eq('id', id)
        .select('*')
        .single();
      data = retry.data;
      error = retry.error;
    }
    if (error && isMissingSchemaError(error)) {
      throw new Error(
        'Please run the latest SQL migration files in Supabase SQL Editor first to enable confirmation features.',
      );
    }
  }
  if (error) throw error;
  return normalizeBooking(data as Record<string, unknown>);
}

export async function deleteBooking(id: number): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const next = readLocalBookings().filter((b) => b.id !== id);
    writeLocalBookings(next);
    return;
  }
  const { error } = await supabase.from('bookings').delete().eq('id', id);
  if (error) throw error;
}

export async function uploadReferenceFiles(
  orderCode: string,
  files: File[],
): Promise<ReferenceFile[]> {
  const uploaded: ReferenceFile[] = [];

  for (const file of files) {
    if (file.size > 6 * 1024 * 1024) {
      throw new Error(`"${file.name}" is larger than 6 MB. Please pick a smaller file.`);
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${orderCode}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`;

    if (!isSupabaseConfigured || !supabase) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      uploaded.push({
        name: file.name,
        path,
        url: dataUrl,
        size: file.size,
        type: file.type,
        uploaded_at: new Date().toISOString(),
      });
      continue;
    }

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(path, file, {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });
    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
    uploaded.push({
      name: file.name,
      path,
      url: urlData.publicUrl,
      size: file.size,
      type: file.type,
      uploaded_at: new Date().toISOString(),
    });
  }

  return uploaded;
}

export async function removeReferenceFile(file: ReferenceFile): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.storage.from(STORAGE_BUCKET).remove([file.path]);
}
