import React, { useMemo } from 'react';
import { ArrowRight, Calendar, Clock, MapPin, Phone, Scissors, Sparkles } from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  Client,
  ServiceItem,
  StaffMember,
} from '../types/salon';
import { parseBookingNotes, type SalonBranch } from '../utils/booking';
import { STATUS_META } from '../utils/status';
import { formatReadableDate, formatTime12h } from '../utils/time';

interface ScheduleTimelineProps {
  date: string;
  openTime: string;
  closeTime: string;
  slotStepMinutes: number;
  currencySymbol: string;
  staff: StaffMember[];
  clients: Client[];
  services: ServiceItem[];
  appointments: Appointment[];
  showCancelled: boolean;
  selectedStaffFilter: string;
  selectedBranch?: 'all' | SalonBranch;
  searchQuery?: string;
  readOnly?: boolean;
  onSelectSlot: (staffId: string, startTime: string) => void;
  onSelectAppointment: (appointment: Appointment) => void;
  onStatusChange?: (id: string, status: AppointmentStatus) => void;
}

export const ScheduleTimeline: React.FC<ScheduleTimelineProps> = ({
  date,
  clients,
  services,
  appointments,
  selectedBranch = 'all',
  readOnly = false,
  onSelectAppointment,
  onStatusChange,
}) => {
  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients]
  );

  const serviceMap = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services]
  );

  const dayBookings = useMemo(() => {
    return appointments
      .filter((a) => {
        if (a.date !== date || a.status === 'cancelled' || a.status === 'no_show') {
          return false;
        }
        if (selectedBranch !== 'all') {
          return parseBookingNotes(a.notes).branch === selectedBranch;
        }
        return true;
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [appointments, date, selectedBranch]);

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      {dayBookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-[#111114] px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#18181B] text-zinc-500">
            <Calendar className="h-6 w-6" />
          </div>
          <p className="mt-3 text-base font-semibold text-zinc-100">
            No bookings for {formatReadableDate(date)}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {readOnly
              ? 'Switch the date above to check bookings for another day.'
              : 'Tap + New Booking to add a booking for this day.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {dayBookings.map((appt) => {
            const client = clientMap.get(appt.clientId);
            const meta = STATUS_META[appt.status];
            const parsedNotes = parseBookingNotes(appt.notes);
            const serviceLabel =
              parsedNotes.service ||
              appt.serviceIds
                .map((id) => serviceMap.get(id)?.name)
                .filter(Boolean)
                .join(', ');

            return (
              <button
                key={appt.id}
                type="button"
                onClick={() => onSelectAppointment(appt)}
                className={`w-full rounded-2xl border border-zinc-800 border-l-4 bg-[#111114] p-4 text-left transition-all hover:border-zinc-700 hover:bg-[#16161A] active:scale-[0.99] ${meta.blockBorder}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-emerald-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span className="tabular-nums">{formatTime12h(appt.startTime)}</span>
                      </span>
                      {parsedNotes.branch && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                            parsedNotes.branch === 'Nawala'
                              ? 'border-sky-500/30 bg-sky-500/15 text-sky-300'
                              : 'border-violet-500/30 bg-violet-500/15 text-violet-300'
                          }`}
                        >
                          <MapPin className="h-2.5 w-2.5" />
                          {parsedNotes.branch}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-base font-semibold text-white">
                      {client?.name ?? 'Unknown Client'}
                      {client?.vip && (
                        <Sparkles className="ml-1.5 inline h-3.5 w-3.5 text-amber-400" />
                      )}
                    </p>
                    {serviceLabel && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-emerald-300/90">
                        <Scissors className="h-3 w-3 shrink-0" />
                        <span className="truncate">{serviceLabel}</span>
                      </p>
                    )}
                    {client?.phone && client.phone !== 'No phone' && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-400">
                        <Phone className="h-3 w-3" />
                        <span className="tabular-nums">{client.phone}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeBg} ${meta.badgeText}`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: meta.dotColor }}
                      />
                      {meta.label}
                    </span>

                    {!readOnly && onStatusChange && meta.nextStatus && meta.nextActionLabel && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onStatusChange(appt.id, meta.nextStatus!);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            onStatusChange(appt.id, meta.nextStatus!);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                      >
                        <span>{meta.nextActionLabel}</span>
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
