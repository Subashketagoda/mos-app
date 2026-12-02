import React from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Edit3,
  MapPin,
  Phone,
  Scissors,
  Sparkles,
  Trash2,
  UserX,
  X,
  XCircle,
} from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  Client,
  ServiceItem,
  StaffMember,
} from '../types/salon';
import { parseBookingNotes } from '../utils/booking';
import { STATUS_META } from '../utils/status';
import { formatDuration, formatReadableDate, formatTime12h } from '../utils/time';

interface AppointmentDetailDrawerProps {
  appointment: Appointment | null;
  client?: Client;
  stylist?: StaffMember;
  services: ServiceItem[];
  currencySymbol: string;
  readOnly?: boolean;
  onClose: () => void;
  onStatusChange: (id: string, status: AppointmentStatus) => void;
  onEdit: (appointment: Appointment) => void;
  onDelete: (id: string) => void;
}

export const AppointmentDetailDrawer: React.FC<AppointmentDetailDrawerProps> = ({
  appointment,
  client,
  services,
  readOnly = false,
  onClose,
  onStatusChange,
  onEdit,
  onDelete,
}) => {
  if (!appointment) return null;

  const meta = STATUS_META[appointment.status];
  const bookedServices = appointment.serviceIds
    .map((id) => services.find((s) => s.id === id))
    .filter((s): s is ServiceItem => Boolean(s));
  const parsedNotes = parseBookingNotes(appointment.notes);
  const serviceText = parsedNotes.service;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs sm:items-stretch sm:justify-end">
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#111114] shadow-2xl sm:h-full sm:max-w-md sm:border-l sm:border-zinc-800">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-800 bg-[#18181B] px-5 py-4">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeBg} ${meta.badgeText}`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: meta.dotColor }}
              />
              {meta.label}
            </span>
            <h2 className="mt-2 text-lg font-semibold text-white">
              {client?.name ?? 'Unknown Client'}
              {client?.vip && <Sparkles className="ml-1.5 inline h-4 w-4 text-amber-400" />}
            </h2>
            {client?.phone && client.phone !== 'No phone' && (
              <a
                href={`tel:${client.phone.replace(/\s+/g, '')}`}
                className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:underline"
              >
                <Phone className="h-3.5 w-3.5" />
                <span className="tabular-nums">{client.phone}</span>
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Primary 1-Click Workflow Action */}
          {!readOnly && meta.nextStatus && meta.nextActionLabel && (
            <button
              type="button"
              onClick={() => onStatusChange(appointment.id, meta.nextStatus!)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-500"
            >
              <span>{meta.nextActionLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {/* Date, Time & Salon Summary */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-800 bg-[#18181B] p-4 text-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                Date
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-medium text-white">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                {formatReadableDate(appointment.date)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                Time
              </p>
              <p className="tabular-nums mt-1 flex items-center gap-1.5 font-medium text-white">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                {formatTime12h(appointment.startTime)}
              </p>
            </div>
            {parsedNotes.branch && (
              <div className="col-span-2 border-t border-zinc-800 pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                  Salon Location
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 font-medium text-white">
                  <MapPin
                    className={`h-3.5 w-3.5 ${
                      parsedNotes.branch === 'Nawala' ? 'text-sky-400' : 'text-violet-400'
                    }`}
                  />
                  <span>{parsedNotes.branch}</span>
                </p>
              </div>
            )}
          </div>

          {/* Service */}
          {(serviceText || bookedServices.length > 0) && (
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Service
              </h3>
              {serviceText ? (
                <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-[#18181B] px-4 py-3 text-sm font-medium text-white">
                  <Scissors className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{serviceText}</span>
                </div>
              ) : (
                <div className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-[#18181B]">
                  {bookedServices.map((svc) => (
                    <div key={svc.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                      <p className="font-medium text-white">{svc.name}</p>
                      <span className="tabular-nums text-xs font-medium text-zinc-400">
                        {formatDuration(svc.durationMinutes)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Secondary Status Controls */}
          {!readOnly && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Actions
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(appointment)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit / Reschedule
                </button>
                {appointment.status !== 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => onStatusChange(appointment.id, 'confirmed')}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
                  >
                    Reset to Confirmed
                  </button>
                )}
                {appointment.status !== 'no_show' && appointment.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => onStatusChange(appointment.id, 'no_show')}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    <UserX className="h-3.5 w-3.5" />
                    Mark No-Show
                  </button>
                )}
                {appointment.status !== 'cancelled' && appointment.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => onStatusChange(appointment.id, 'cancelled')}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel Booking
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-[#18181B] px-5 py-3.5">
          {!readOnly ? (
            <button
              type="button"
              onClick={() => {
                onDelete(appointment.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          ) : (
            <span className="text-xs font-medium text-zinc-500">Staff View-Only</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
