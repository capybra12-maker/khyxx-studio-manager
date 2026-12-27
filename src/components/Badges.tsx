import type {
  AssignmentStatus,
  BookingApproval,
  EventType,
  ServiceType,
  WorkStatus,
} from '../types';
import { EVENT_CATALOG, SERVICE_CATALOG } from '../lib/catalog';
import { platformPillStyle, statusLabel, statusStyle, themePillStyle } from '../lib/format';

export function AssignmentStatusBadge({ status }: { status: AssignmentStatus }) {
  if (status === 'accepted') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap bg-[#e6f4ea] text-[#1f6a34] border-[#c5e5cd]">
        Accepted
      </span>
    );
  }
  if (status === 'declined') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap bg-[#fdeceb] text-[#9b2c2c] border-[#f4c7c4]">
        Declined
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap bg-[#fef6dc] text-[#8a610a] border-[#f4df9b]">
      Awaiting reply
    </span>
  );
}

export function BookingStatusBadge({ status }: { status: BookingApproval }) {
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap bg-[#fef6dc] text-[#8a610a] border-[#f4df9b]">
        Pending
      </span>
    );
  }
  if (status === 'declined') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap bg-[#fdeceb] text-[#9b2c2c] border-[#f4c7c4]">
        Unavailable
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap bg-[#e6f4ea] text-[#1f6a34] border-[#c5e5cd]">
      Confirmed
    </span>
  );
}

export function StatusBadge({ status }: { status: WorkStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${statusStyle(status)}`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function FormStatusBadge({ completed }: { completed: boolean }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
        completed
          ? 'bg-[#e6f4ea] text-[#1f6a34] border-[#c5e5cd]'
          : 'bg-[#fdeceb] text-[#9b2c2c] border-[#f4c7c4]'
      }`}
    >
      {completed ? 'Yes' : 'Pending'}
    </span>
  );
}

export function ServiceBadge({ service }: { service: ServiceType }) {
  const styles: Record<ServiceType, string> = {
    template: 'bg-[#fff2d9] text-[#8a5706] border-[#f6dfa8]',
    website: 'bg-[#fceae2] text-[#9a441e] border-[#f4d0be]',
    web_print: 'bg-[#e4f1fd] text-[#1d588e] border-[#c2def7]',
    save_the_date: 'bg-[#eff2e1] text-[#4b531b] border-[#d8dfc0]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${styles[service]}`}
    >
      {SERVICE_CATALOG[service]?.shortLabel ?? service}
    </span>
  );
}

export function EventBadge({ eventType }: { eventType: EventType }) {
  const item = EVENT_CATALOG[eventType];
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
        item?.badgeColor ?? 'bg-[#f1edf2] text-[#4c3e4f] border-[#e0d8e3]'
      }`}
    >
      {item?.shortLabel ?? eventType}
    </span>
  );
}

export function ThemePill({ theme }: { theme: string }) {
  if (!theme.trim()) return <span className="text-xs text-[#a596a8]">—</span>;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${themePillStyle(theme)}`}
    >
      {theme}
    </span>
  );
}

export function PlatformPill({ platform }: { platform: string }) {
  if (!platform.trim()) return <span className="text-xs text-[#a596a8]">—</span>;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${platformPillStyle(platform)}`}
    >
      {platform}
    </span>
  );
}
