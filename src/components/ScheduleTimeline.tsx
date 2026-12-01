import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Clock, Plus, Sparkles, UserCheck } from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  Client,
  ServiceItem,
  StaffMember,
} from '../types/salon';
import { STATUS_META } from '../utils/status';
import {
  formatDuration,
  formatTime12h,
  getTodayISO,
  minutesToTime,
  timeToMinutes,
} from '../utils/time';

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
  searchQuery?: string;
  readOnly?: boolean;
  onSelectSlot: (staffId: string, startTime: string) => void;
  onSelectAppointment: (appointment: Appointment) => void;
  onStatusChange?: (id: string, status: AppointmentStatus) => void;
}

const ROW_HEIGHT = 24; // px per 15-min slot (96px per hour)

export const ScheduleTimeline: React.FC<ScheduleTimelineProps> = ({
  date,
  openTime,
  closeTime,
  slotStepMinutes,
  currencySymbol: _currencySymbol,
  staff,
  clients,
  services,
  appointments,
  showCancelled,
  selectedStaffFilter,
  searchQuery = '',
  readOnly = false,
  onSelectSlot,
  onSelectAppointment,
  onStatusChange,
}) => {
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const isToday = date === getTodayISO();

  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients]
  );
  const serviceMap = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services]
  );
  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);

  const visibleStaff = useMemo(() => {
    const active = staff.filter((s) => s.active);
    if (selectedStaffFilter === 'all') return active;
    return active.filter((s) => s.id === selectedStaffFilter);
  }, [staff, selectedStaffFilter]);

  const dayAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appointments.filter((a) => {
      if (a.date !== date) return false;
      if (!showCancelled && (a.status === 'cancelled' || a.status === 'no_show')) {
        return false;
      }
      if (!q) return true;
      const client = clientMap.get(a.clientId);
      const stylist = staffMap.get(a.staffId);
      const svcNames = a.serviceIds
        .map((id) => serviceMap.get(id)?.name ?? '')
        .join(' ')
        .toLowerCase();
      return (
        (client?.name.toLowerCase().includes(q) ?? false) ||
        (client?.phone.toLowerCase().includes(q) ?? false) ||
        (stylist?.name.toLowerCase().includes(q) ?? false) ||
        svcNames.includes(q)
      );
    });
  }, [appointments, date, showCancelled, searchQuery, clientMap, staffMap, serviceMap]);

  // Auto-expand timeline bounds if any booking falls outside salon open/close hours
  const { startMin, endMin } = useMemo(() => {
    let minM = timeToMinutes(openTime);
    let maxM = timeToMinutes(closeTime);
    for (const a of dayAppointments) {
      const s = timeToMinutes(a.startTime);
      const e = s + a.durationMinutes;
      if (s < minM) minM = Math.floor(s / 60) * 60;
      if (e > maxM) maxM = Math.ceil(e / 60) * 60;
    }
    return { startMin: minM, endMin: maxM };
  }, [openTime, closeTime, dayAppointments]);

  const totalSlots = Math.floor((endMin - startMin) / slotStepMinutes);
  const totalHeight = totalSlots * ROW_HEIGHT;

  const sortedMobileAppointments = useMemo(() => {
    const visibleIds = new Set(visibleStaff.map((s) => s.id));
    return [...dayAppointments]
      .filter((a) => visibleIds.has(a.staffId))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [dayAppointments, visibleStaff]);

  const slots = useMemo(() => {
    const arr: { index: number; minutes: number; time: string; isHour: boolean }[] = [];
    for (let i = 0; i < totalSlots; i++) {
      const m = startMin + i * slotStepMinutes;
      arr.push({
        index: i,
        minutes: m,
        time: minutesToTime(m),
        isHour: m % 60 === 0,
      });
    }
    return arr;
  }, [totalSlots, startMin, slotStepMinutes]);

  const nowTopPx = ((nowMinutes - startMin) / slotStepMinutes) * ROW_HEIGHT;
  const showNowLine = isToday && nowMinutes >= startMin && nowMinutes <= endMin;

  if (visibleStaff.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#E6E2D8] bg-white py-20 text-center">
        <p className="text-base font-semibold text-zinc-800">No active stylists selected</p>
        <p className="mt-1 text-sm text-zinc-500">
          Enable staff members in the Staff tab or switch the filter to All Staff.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Mobile-First Agenda View (< 768px) */}
      <div className="space-y-2.5 md:hidden">
        {sortedMobileAppointments.length === 0 ? (
          <div className="rounded-xl border border-[#E6E2D8] bg-white px-4 py-12 text-center">
            <p className="text-sm font-semibold text-zinc-800">No bookings for this day</p>
            <p className="mt-1 text-xs text-zinc-500">
              {readOnly
                ? 'Switch the date or stylist filter above to check other bookings.'
                : 'Tap + New Booking or Walk-In above to schedule a client.'}
            </p>
          </div>
        ) : (
          sortedMobileAppointments.map((appt) => {
            const client = clientMap.get(appt.clientId);
            const stylist = staffMap.get(appt.staffId);
            const svcNames = appt.serviceIds
              .map((id) => serviceMap.get(id)?.name)
              .filter(Boolean)
              .join(' + ');
            const meta = STATUS_META[appt.status];

            return (
              <button
                key={appt.id}
                type="button"
                onClick={() => onSelectAppointment(appt)}
                className={`w-full rounded-xl border border-[#E6E2D8] border-l-4 bg-white p-3.5 text-left shadow-xs transition-active active:scale-[0.99] ${meta.blockBorder}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="tabular-nums text-sm font-bold text-zinc-900">
                        {formatTime12h(appt.startTime)}
                      </span>
                      <span className="tabular-nums text-xs text-zinc-500">
                        · {formatDuration(appt.durationMinutes)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-base font-semibold text-zinc-900">
                      {client?.name ?? 'Unknown Client'}
                      {client?.vip && (
                        <Sparkles className="ml-1 inline h-3.5 w-3.5 text-amber-600" />
                      )}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeBg} ${meta.badgeText}`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: meta.dotColor }}
                    />
                    {meta.label}
                  </span>
                </div>

                {svcNames && (
                  <p className="mt-1.5 truncate text-xs font-medium text-zinc-700">
                    {svcNames}
                  </p>
                )}

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#F3F1EC] pt-2 text-xs">
                  <div className="flex items-center gap-1.5 text-zinc-600">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: stylist?.color ?? '#71717A' }}
                    />
                    <span className="font-medium text-zinc-800">
                      {stylist?.name ?? 'Unassigned'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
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
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1F4E46] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        <span>{meta.nextActionLabel}</span>
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Desktop / Tablet Multi-Column Timeline (>= 768px) */}
      <div className="hidden md:flex flex-col overflow-hidden rounded-xl border border-[#E6E2D8] bg-white shadow-xs">
      {/* Horizontal scroll wrapper for smaller screens */}
      <div className="overflow-x-auto">
        <div className="min-w-[780px]">
          {/* Sticky Staff Header */}
          <div
            className="grid border-b border-[#E6E2D8] bg-[#FAF9F6]"
            style={{
              gridTemplateColumns: `76px repeat(${visibleStaff.length}, minmax(180px, 1fr))`,
            }}
          >
            <div className="flex items-center justify-center border-r border-[#E6E2D8] px-2 py-3 text-xs font-medium text-zinc-500">
              Time
            </div>
            {visibleStaff.map((member) => {
              const memberAppts = dayAppointments.filter(
                (a) =>
                  a.staffId === member.id &&
                  a.status !== 'cancelled' &&
                  a.status !== 'no_show'
              );
              const inChairNow = memberAppts.some((a) => a.status === 'in_chair');

              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-2 border-r border-[#E6E2D8] px-3.5 py-3 last:border-r-0"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                      style={{ backgroundColor: member.color }}
                    >
                      {member.name
                        .split(' ')
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join('')}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-zinc-900">
                          {member.name}
                        </p>
                        {inChairNow && (
                          <span
                            title="Currently with a client"
                            className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#1F4E46]"
                          />
                        )}
                      </div>
                      <p className="truncate text-[11px] text-zinc-500">
                        {formatTime12h(member.shiftStart)} – {formatTime12h(member.shiftEnd)}
                      </p>
                    </div>
                  </div>
                  <span className="tabular-nums shrink-0 rounded-md bg-[#EFECE6] px-2 py-0.5 text-xs font-medium text-zinc-700">
                    {memberAppts.length}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Scrollable Time Grid */}
          <div className="relative max-h-[calc(100vh-250px)] min-h-[480px] overflow-y-auto">
            <div
              className="relative grid"
              style={{
                height: `${totalHeight}px`,
                gridTemplateColumns: `76px repeat(${visibleStaff.length}, minmax(180px, 1fr))`,
              }}
            >
              {/* Left Time Rail */}
              <div className="relative border-r border-[#E6E2D8] bg-[#FAF9F6]/70 select-none">
                {slots.map((slot) => (
                  <div
                    key={slot.time}
                    style={{ height: `${ROW_HEIGHT}px` }}
                    className={`relative pr-2.5 text-right ${
                      slot.isHour ? 'border-t border-[#E6E2D8]' : 'border-t border-[#F1EFE9]'
                    }`}
                  >
                    {slot.isHour && (
                      <span className="tabular-nums -top-2 relative text-[11px] font-medium text-zinc-500">
                        {formatTime12h(slot.time)}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Staff Columns */}
              {visibleStaff.map((member) => {
                const shiftStartMin = timeToMinutes(member.shiftStart);
                const shiftEndMin = timeToMinutes(member.shiftEnd);
                const memberAppts = dayAppointments.filter((a) => a.staffId === member.id);

                return (
                  <div
                    key={member.id}
                    className="relative border-r border-[#E6E2D8] last:border-r-0"
                  >
                    {/* Clickable 15-min background slots */}
                    {slots.map((slot) => {
                      const isOffShift =
                        slot.minutes < shiftStartMin || slot.minutes >= shiftEndMin;

                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={readOnly}
                          onClick={() => !readOnly && onSelectSlot(member.id, slot.time)}
                          style={{ height: `${ROW_HEIGHT}px` }}
                          className={`group flex w-full items-center justify-between px-2 text-left transition-colors ${
                            slot.isHour
                              ? 'border-t border-[#E6E2D8]'
                              : 'border-t border-[#F3F1EC]'
                          } ${
                            isOffShift
                              ? 'bg-[#F5F3EE]/80'
                              : readOnly
                                ? 'bg-white cursor-default'
                                : 'bg-white hover:bg-[#F3F7F5]'
                          }`}
                          title={
                            readOnly
                              ? formatTime12h(slot.time)
                              : `Book ${member.name} at ${formatTime12h(slot.time)}`
                          }
                        >
                          {!readOnly && (
                            <span className="opacity-0 transition-opacity group-hover:opacity-100 flex items-center gap-1 text-[11px] font-medium text-[#1F4E46]">
                              <Plus className="h-3 w-3" />
                              <span className="tabular-nums">{formatTime12h(slot.time)}</span>
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {/* Appointment Blocks */}
                    {memberAppts.map((appt) => {
                      const apptStartMin = timeToMinutes(appt.startTime);
                      const topPx = ((apptStartMin - startMin) / slotStepMinutes) * ROW_HEIGHT;
                      const heightPx = Math.max(
                        ROW_HEIGHT * 1.5,
                        (appt.durationMinutes / slotStepMinutes) * ROW_HEIGHT - 2
                      );
                      const client = clientMap.get(appt.clientId);
                      const svcNames = appt.serviceIds
                        .map((id) => serviceMap.get(id)?.name)
                        .filter(Boolean)
                        .join(' + ');
                      const meta = STATUS_META[appt.status];
                      const isCompact = appt.durationMinutes <= 30;

                      return (
                        <button
                          key={appt.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectAppointment(appt);
                          }}
                          style={{
                            top: `${topPx + 1}px`,
                            height: `${heightPx}px`,
                          }}
                          className={`absolute right-1.5 left-1.5 z-10 flex flex-col justify-between overflow-hidden rounded-lg border border-black/8 border-l-4 px-2.5 py-1.5 text-left shadow-xs transition-all hover:z-20 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#1F4E46] ${meta.blockBg} ${meta.blockBorder} ${meta.blockText}`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="truncate text-xs font-semibold">
                                {client?.name ?? 'Unknown Client'}
                                {client?.vip && (
                                  <Sparkles className="ml-1 inline h-3 w-3 text-amber-600" />
                                )}
                              </span>
                              <span className="tabular-nums shrink-0 text-[10px] font-semibold opacity-80">
                                {formatTime12h(appt.startTime)}
                              </span>
                            </div>
                            {!isCompact && svcNames && (
                              <p className="mt-0.5 truncate text-[11px] opacity-85">
                                {svcNames}
                              </p>
                            )}
                          </div>

                          {heightPx >= 54 && (
                            <div className="flex items-center justify-between gap-1 text-[10px] font-medium opacity-80">
                              <span className="flex items-center gap-1 truncate">
                                <Clock className="h-2.5 w-2.5 shrink-0" />
                                <span className="tabular-nums">
                                  {formatDuration(appt.durationMinutes)}
                                </span>
                                {appt.notes && (
                                  <AlertCircle className="ml-0.5 h-2.5 w-2.5 shrink-0" />
                                )}
                              </span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}

              {/* Current Time Indicator */}
              {showNowLine && (
                <div
                  style={{ top: `${nowTopPx}px` }}
                  className="pointer-events-none absolute right-0 left-[76px] z-30 flex items-center"
                >
                  <div className="-ml-1.5 h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
                  <div className="h-[1.5px] w-full bg-[#DC2626]/85" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E2D8] bg-[#FAF9F6] px-4 py-2 text-xs text-zinc-600">
        <div className="flex flex-wrap items-center gap-4">
          {(['confirmed', 'checked_in', 'in_chair', 'completed'] as const).map((st) => (
            <span key={st} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: STATUS_META[st].dotColor }}
              />
              <span>{STATUS_META[st].label}</span>
            </span>
          ))}
        </div>
        <div className="flex items-center gap-1.5 text-zinc-500">
          <UserCheck className="h-3.5 w-3.5" />
          <span>
            {readOnly
              ? 'View-only mode · Click any booking card to view details'
              : 'Click any empty slot to book · Click any card to check in or edit'}
          </span>
        </div>
      </div>
      </div>
    </div>
  );
};
