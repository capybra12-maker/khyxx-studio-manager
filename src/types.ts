export type AppRole = 'client' | 'employee' | 'admin';

export interface StaffSession {
  userId: string;
  email: string;
  role: 'employee' | 'admin';
  displayName: string;
}

export type EventType =
  | 'wedding'
  | 'debut'
  | 'birthday_7th'
  | 'christening'
  | 'baby_shower'
  | 'save_the_date';

export type ServiceType = 'template' | 'website' | 'web_print' | 'save_the_date';

export type WorkStatus = 'not_started' | 'in_progress' | 'completed';

export type BookingApproval = 'pending' | 'confirmed' | 'declined';

export type AssignmentStatus = 'pending' | 'accepted' | 'declined';

export interface BlockedDate {
  blocked_date: string;
  reason: string;
}

export interface DaySlotCount {
  pending: number;
  confirmed: number;
}

export interface CalendarAvailability {
  max_per_day: number;
  blocked_dates: BlockedDate[];
  counts: Record<string, DaySlotCount>;
  schemaReady: boolean;
}

export type AddonKey =
  | 'music'
  | 'rsvp_form'
  | 'map_links'
  | 'venue_illustration'
  | 'elegant_attire'
  | 'love_story'
  | 'timeline'
  | 'countdown'
  | 'video'
  | 'album'
  | 'faqs';

export interface ReferenceFile {
  name: string;
  path: string;
  url: string;
  size: number;
  type: string;
  uploaded_at: string;
}

export interface Booking {
  id: number;
  order_code: string;
  client_name: string;
  client_contact: string;
  booked_date: string;
  event_type: EventType;
  service_availed: ServiceType;
  front_name: string;
  event_date: string | null;
  theme: string;
  platform: string;
  form_completed: boolean;
  status: WorkStatus;
  booking_status: BookingApproval;
  availability_note: string;
  confirmed_at: string | null;
  selected_addons: AddonKey[];
  amount_due: number;
  paid: boolean;
  amount_paid: number;
  assigned_editor: string;
  assignment_status: AssignmentStatus;
  assignment_note: string;
  assignment_responded_at: string | null;
  form_data: Record<string, string>;
  reference_files: ReferenceFile[];
  staff_notes: string;
  created_at: string;
  updated_at: string;
}

export interface StudioSettings {
  id: number;
  studio_name: string;
  studio_subtitle: string;
  contact_note: string;
  commission_rate: number;
  max_bookings_per_day: number;
  editors: string[];
  platforms: string[];
  package_prices: Record<ServiceType, number>;
  addon_prices: Record<AddonKey, number>;
  updated_at?: string;
}

export type NewBookingInput = {
  client_name: string;
  client_contact: string;
  booked_date: string;
  event_type: EventType;
  service_availed: ServiceType;
  front_name: string;
  event_date: string | null;
  theme: string;
  platform: string;
  selected_addons: AddonKey[];
  amount_due: number;
  paid?: boolean;
  amount_paid?: number;
  assigned_editor?: string;
  staff_notes?: string;
  booking_status?: BookingApproval;
  availability_note?: string;
};

export type BookingUpdateInput = Partial<
  Omit<Booking, 'id' | 'order_code' | 'created_at' | 'updated_at'>
>;
