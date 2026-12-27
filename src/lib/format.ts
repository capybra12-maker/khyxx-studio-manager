import type { Booking, WorkStatus } from '../types';
import { EVENT_CATALOG, SERVICE_CATALOG } from './catalog';

export function greetingForNow(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function formatPHP(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${Number(parts[1])}/${Number(parts[2])}/${parts[0].slice(2)}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function statusLabel(status: WorkStatus): string {
  if (status === 'in_progress') return 'In progress';
  if (status === 'completed') return 'Completed';
  return 'Not started';
}

export function statusStyle(status: WorkStatus): string {
  if (status === 'completed') return 'bg-[#e6f4ea] text-[#1f6a34] border-[#c5e5cd]';
  if (status === 'in_progress') return 'bg-[#fef6dc] text-[#8a610a] border-[#f4df9b]';
  return 'bg-[#e8f2fd] text-[#1d5a9e] border-[#c7def8]';
}

export function themePillStyle(theme: string): string {
  const t = theme.toLowerCase();
  if (t.includes('sage')) return 'bg-[#e4f0e0] text-[#355a2e]';
  if (t.includes('olive')) return 'bg-[#e9ecd4] text-[#4c5617]';
  if (t.includes('burgundy') || t.includes('maroon') || t.includes('red'))
    return 'bg-[#f8e1e4] text-[#7c1f2c]';
  if (t.includes('blue')) return 'bg-[#e1edf8] text-[#22507a]';
  if (t.includes('spring') || t.includes('whimsical') || t.includes('pink') || t.includes('rose'))
    return 'bg-[#fbe7ec] text-[#833048]';
  if (t.includes('gold') || t.includes('yellow') || t.includes('champagne'))
    return 'bg-[#faf0d7] text-[#735512]';
  if (t.includes('lavender') || t.includes('plum') || t.includes('lilac'))
    return 'bg-[#efe6f7] text-[#583770]';
  return 'bg-[#f1edf2] text-[#4c3e4f]';
}

export function platformPillStyle(platform: string): string {
  const p = platform.toLowerCase();
  if (p.includes('tiktok')) return 'bg-[#212126] text-white';
  if (p.includes('fb') || p.includes('facebook')) return 'bg-[#fce6f1] text-[#8a2356]';
  if (p.includes('insta')) return 'bg-[#f5e8fb] text-[#6d2d8e]';
  if (p.includes('messenger')) return 'bg-[#e2f0fe] text-[#1a589c]';
  return 'bg-[#f1edf2] text-[#493d4c]';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function exportBookingsCSV(bookings: Booking[], commissionRate: number): void {
  const headers = [
    'Order ID',
    'Client Name',
    'Contact',
    'Booked Date',
    'Event Type',
    'Service Availed',
    'Front Name',
    'Event Date',
    'Order Form Completed',
    'Booking Approval',
    'Theme',
    'Platform',
    'Status',
    'Amount Due',
    'Paid',
    'Amount Paid',
    `${commissionRate}% Share`,
    'Assigned Editor',
    'Editor Response',
    'Staff Notes',
  ];

  const escape = (val: string | number | boolean | null | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = bookings.map((b) => {
    const share = Math.round(((b.amount_paid || 0) * commissionRate) / 100);
    return [
      b.order_code,
      b.client_name,
      b.client_contact,
      b.booked_date,
      EVENT_CATALOG[b.event_type]?.shortLabel ?? b.event_type,
      SERVICE_CATALOG[b.service_availed]?.shortLabel ?? b.service_availed,
      b.front_name,
      b.event_date ?? '',
      b.form_completed ? 'YES' : 'NO',
      b.booking_status === 'declined'
        ? 'Unavailable'
        : b.booking_status === 'pending'
          ? 'Pending'
          : 'Confirmed',
      b.theme,
      b.platform,
      statusLabel(b.status),
      b.amount_due,
      b.paid ? 'YES' : 'NO',
      b.amount_paid,
      share,
      b.assigned_editor,
      b.assigned_editor
        ? b.assignment_status === 'accepted'
          ? 'Accepted'
          : b.assignment_status === 'declined'
            ? 'Declined'
            : 'Pending'
        : '',
      b.staff_notes,
    ]
      .map(escape)
      .join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `khyxx-digitals-tracker-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
