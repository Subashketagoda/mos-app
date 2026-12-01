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
    dotColor: '#60A5FA',
    badgeBg: 'bg-blue-500/15 border-blue-500/30',
    badgeText: 'text-blue-300',
    blockBg: 'bg-[#111114]',
    blockBorder: 'border-l-[#3B82F6]',
    blockText: 'text-zinc-100',
    nextActionLabel: 'Check In',
    nextStatus: 'checked_in',
  },
  checked_in: {
    label: 'Checked In',
    dotColor: '#FBBF24',
    badgeBg: 'bg-amber-500/15 border-amber-500/30',
    badgeText: 'text-amber-300',
    blockBg: 'bg-[#111114]',
    blockBorder: 'border-l-[#F59E0B]',
    blockText: 'text-zinc-100',
    nextActionLabel: 'Seat in Chair',
    nextStatus: 'in_chair',
  },
  in_chair: {
    label: 'In Chair',
    dotColor: '#34D399',
    badgeBg: 'bg-emerald-500/15 border-emerald-500/30',
    badgeText: 'text-emerald-300',
    blockBg: 'bg-[#111114]',
    blockBorder: 'border-l-[#10B981]',
    blockText: 'text-zinc-100',
    nextActionLabel: 'Complete',
    nextStatus: 'completed',
  },
  completed: {
    label: 'Completed',
    dotColor: '#A1A1AA',
    badgeBg: 'bg-zinc-500/15 border-zinc-600/40',
    badgeText: 'text-zinc-300',
    blockBg: 'bg-[#111114]',
    blockBorder: 'border-l-[#71717A]',
    blockText: 'text-zinc-300',
  },
  no_show: {
    label: 'No-Show',
    dotColor: '#F87171',
    badgeBg: 'bg-red-500/15 border-red-500/30',
    badgeText: 'text-red-300',
    blockBg: 'bg-[#111114]',
    blockBorder: 'border-l-[#EF4444]',
    blockText: 'text-zinc-300',
  },
  cancelled: {
    label: 'Cancelled',
    dotColor: '#71717A',
    badgeBg: 'bg-zinc-800 border-zinc-700',
    badgeText: 'text-zinc-400',
    blockBg: 'bg-[#111114]/70',
    blockBorder: 'border-l-zinc-600',
    blockText: 'text-zinc-400',
  },
};

export const SOURCE_LABELS: Record<BookingSource, string> = {
  phone: 'Phone Call',
  walk_in: 'Walk-In',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram DM',
  repeat: 'Rebooked at Desk',
};
