import type { AppointmentStatus, BookingSource } from '../types/salon';

export interface StatusMeta {
  label: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
  blockBg: string;
  blockBorder: string;
  blockText: string;
  nextActionLabel?: string;
  nextStatus?: AppointmentStatus;
}

export const STATUS_META: Record<AppointmentStatus, StatusMeta> = {
  confirmed: {
    label: 'Confirmed',
    dotColor: '#2563EB',
    badgeBg: 'bg-blue-50 border-blue-200',
    badgeText: 'text-blue-700',
    blockBg: 'bg-[#EFF6FF]',
    blockBorder: 'border-l-[#2563EB]',
    blockText: 'text-[#1E3A8A]',
    nextActionLabel: 'Check In',
    nextStatus: 'checked_in',
  },
  checked_in: {
    label: 'Checked In',
    dotColor: '#D97706',
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-800',
    blockBg: 'bg-[#FFFBEB]',
    blockBorder: 'border-l-[#D97706]',
    blockText: 'text-[#78350F]',
    nextActionLabel: 'Seat in Chair',
    nextStatus: 'in_chair',
  },
  in_chair: {
    label: 'In Chair',
    dotColor: '#1F4E46',
    badgeBg: 'bg-emerald-50 border-emerald-200',
    badgeText: 'text-[#1F4E46]',
    blockBg: 'bg-[#ECFDF5]',
    blockBorder: 'border-l-[#1F4E46]',
    blockText: 'text-[#143630]',
    nextActionLabel: 'Complete & Checkout',
    nextStatus: 'completed',
  },
  completed: {
    label: 'Completed',
    dotColor: '#52525B',
    badgeBg: 'bg-zinc-100 border-zinc-200',
    badgeText: 'text-zinc-700',
    blockBg: 'bg-[#F4F4F5]',
    blockBorder: 'border-l-[#71717A]',
    blockText: 'text-[#3F3F46]',
  },
  no_show: {
    label: 'No-Show',
    dotColor: '#DC2626',
    badgeBg: 'bg-red-50 border-red-200',
    badgeText: 'text-red-700',
    blockBg: 'bg-[#FEF2F2]',
    blockBorder: 'border-l-[#DC2626]',
    blockText: 'text-[#7F1D1D]',
  },
  cancelled: {
    label: 'Cancelled',
    dotColor: '#9CA3AF',
    badgeBg: 'bg-zinc-100 border-zinc-200',
    badgeText: 'text-zinc-500',
    blockBg: 'bg-zinc-100/70',
    blockBorder: 'border-l-zinc-400',
    blockText: 'text-zinc-500',
  },
};

export const SOURCE_LABELS: Record<BookingSource, string> = {
  phone: 'Phone Call',
  walk_in: 'Walk-In',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram DM',
  repeat: 'Rebooked at Desk',
};
