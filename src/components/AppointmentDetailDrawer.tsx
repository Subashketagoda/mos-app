import React from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Edit3,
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
import { SOURCE_LABELS, STATUS_META } from '../utils/status';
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
  stylist,
  services,
  currencySymbol,
  readOnly = false,
  onClose,
  onStatusChange,
  onEdit,
  onDelete,
}) => {
  if (!appointment) return null;

  const meta = STATUS_META[appointment.status];
  const bookedServices = services.filter((s) => appointment.serviceIds.includes(s.id));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E6E2D8] bg-[#FAF9F6] px-6 py-4">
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
            <h2 className="mt-2 text-lg font-semibold text-zinc-900">
              {client?.name ?? 'Unknown Client'}
              {client?.vip && <Sparkles className="ml-1.5 inline h-4 w-4 text-amber-600" />}
            </h2>
            {client?.phone && (
              <a
                href={`tel:${client.phone.replace(/\s+/g, '')}`}
                className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#1F4E46] hover:underline"
              >
                <Phone className="h-3.5 w-3.5" />
                <span className="tabular-nums">{client.phone}</span>
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Primary 1-Click Workflow Action */}
          {!readOnly && meta.nextStatus && meta.nextActionLabel && (
            <button
              type="button"
              onClick={() => onStatusChange(appointment.id, meta.nextStatus!)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F4E46] px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#163A34]"
            >
              <span>{meta.nextActionLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {/* Timing & Stylist Summary */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E6E2D8] bg-[#FAF9F6] p-4 text-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Date
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-medium text-zinc-900">
                <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                {formatReadableDate(appointment.date)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Time & Duration
              </p>
              <p className="tabular-nums mt-1 flex items-center gap-1.5 font-medium text-zinc-900">
                <Clock className="h-3.5 w-3.5 text-zinc-500" />
                {formatTime12h(appointment.startTime)} ({formatDuration(appointment.durationMinutes)})
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Assigned Stylist
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-medium text-zinc-900">
                <Scissors className="h-3.5 w-3.5 text-zinc-500" />
                {stylist?.name ?? 'Unassigned'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Source
              </p>
              <p className="mt-1 font-medium text-zinc-900">
                {SOURCE_LABELS[appointment.source]}
              </p>
            </div>
          </div>

          {/* Services & Total */}
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Booked Services
            </h3>
            <div className="divide-y divide-[#EFECE6] rounded-xl border border-[#E6E2D8] bg-white">
              {bookedServices.length > 0 ? (
                bookedServices.map((svc) => (
                  <div key={svc.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-zinc-900">{svc.name}</p>
                      <p className="tabular-nums text-xs text-zinc-500">
                        {formatDuration(svc.durationMinutes)}
                      </p>
                    </div>
                    <span className="tabular-nums font-semibold text-zinc-800">
                      {currencySymbol}
                      {svc.price.toLocaleString()}
                    </span>
                  </div>
                ))
              ) : (
                <div className="px-4 py-3 text-sm text-zinc-500">Custom booking</div>
              )}
              <div className="flex items-center justify-between bg-[#FAF9F6] px-4 py-3 text-sm font-semibold text-zinc-900">
                <span>Total</span>
                <span className="tabular-nums text-base">
                  {currencySymbol}
                  {appointment.price.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Client Formula / Allergy Notes */}
          {client?.notes && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
              <p className="font-semibold">Client Card & Formula Notes</p>
              <p className="mt-1 leading-relaxed">{client.notes}</p>
            </div>
          )}

          {/* Booking Specific Notes */}
          {appointment.notes && (
            <div className="rounded-xl border border-[#E6E2D8] bg-[#FAF9F6] p-3.5 text-xs text-zinc-800">
              <p className="font-semibold text-zinc-600">Booking Note</p>
              <p className="mt-1 leading-relaxed">{appointment.notes}</p>
            </div>
          )}

          {/* Secondary Status Controls */}
          {!readOnly && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Desk Actions
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onEdit(appointment)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit / Reschedule
              </button>
              {appointment.status !== 'confirmed' && (
                <button
                  type="button"
                  onClick={() => onStatusChange(appointment.id, 'confirmed')}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
                >
                  Reset to Confirmed
                </button>
              )}
              {appointment.status !== 'no_show' && appointment.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() => onStatusChange(appointment.id, 'no_show')}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50/60 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100/70"
                >
                  <UserX className="h-3.5 w-3.5" />
                  Mark No-Show
                </button>
              )}
              {appointment.status !== 'cancelled' && appointment.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() => onStatusChange(appointment.id, 'cancelled')}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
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
        <div className="flex items-center justify-between border-t border-[#E6E2D8] bg-[#FAF9F6] px-6 py-3.5">
          {!readOnly ? (
            <button
              type="button"
              onClick={() => {
                onDelete(appointment.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Record
            </button>
          ) : (
            <span className="text-xs font-medium text-zinc-500">Staff View-Only</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
