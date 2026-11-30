import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, Sparkles } from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  Client,
  ServiceItem,
  StaffMember,
} from '../types/salon';
import { SOURCE_LABELS, STATUS_META } from '../utils/status';
import { formatDuration, formatReadableDate, formatTime12h } from '../utils/time';

interface QueueViewProps {
  date: string;
  currencySymbol: string;
  appointments: Appointment[];
  clients: Client[];
  staff: StaffMember[];
  services: ServiceItem[];
  readOnly?: boolean;
  onSelectAppointment: (appt: Appointment) => void;
  onStatusChange: (id: string, status: AppointmentStatus) => void;
}

export const QueueView: React.FC<QueueViewProps> = ({
  date,
  currencySymbol,
  appointments,
  clients,
  staff,
  services,
  readOnly = false,
  onSelectAppointment,
  onStatusChange,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [scope, setScope] = useState<'selected_date' | 'all_dates'>('selected_date');

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);
  const serviceMap = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return appointments
      .filter((a) => {
        if (scope === 'selected_date' && a.date !== date) return false;
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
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
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.startTime.localeCompare(b.startTime);
      });
  }, [appointments, scope, date, statusFilter, query, clientMap, staffMap, serviceMap]);

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E2D8] bg-white p-3.5">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search client, phone, stylist, or service..."
            className="w-full rounded-lg border border-zinc-200 bg-[#FAF9F6] py-2 pr-3 pl-9 text-sm focus:border-[#1F4E46] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setScope('selected_date')}
              className={`rounded-md px-3 py-1.5 transition-colors ${
                scope === 'selected_date'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {formatReadableDate(date)}
            </button>
            <button
              type="button"
              onClick={() => setScope('all_dates')}
              className={`rounded-md px-3 py-1.5 transition-colors ${
                scope === 'all_dates'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              All Dates
            </button>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 focus:border-[#1F4E46] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="checked_in">Checked In</option>
            <option value="in_chair">In Chair</option>
            <option value="completed">Completed</option>
            <option value="no_show">No-Show</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#E6E2D8] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6E2D8] bg-[#FAF9F6] text-xs font-semibold text-zinc-500">
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Services</th>
                <th className="px-4 py-3">Stylist</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                {!readOnly && <th className="px-4 py-3 text-right">Quick Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={readOnly ? 6 : 7} className="px-4 py-12 text-center text-sm text-zinc-500">
                    No bookings match the current filter.
                  </td>
                </tr>
              ) : (
                rows.map((appt) => {
                  const client = clientMap.get(appt.clientId);
                  const stylist = staffMap.get(appt.staffId);
                  const svcNames = appt.serviceIds
                    .map((id) => serviceMap.get(id)?.name)
                    .filter(Boolean)
                    .join(' + ');
                  const meta = STATUS_META[appt.status];

                  return (
                    <tr
                      key={appt.id}
                      onClick={() => onSelectAppointment(appt)}
                      className="cursor-pointer transition-colors hover:bg-[#FAF9F6]"
                    >
                      <td className="tabular-nums px-4 py-3 whitespace-nowrap">
                        <div className="font-semibold text-zinc-900">
                          {formatTime12h(appt.startTime)}
                        </div>
                        <div className="text-xs text-zinc-500">
                          {scope === 'all_dates' ? `${appt.date} · ` : ''}
                          {formatDuration(appt.durationMinutes)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 font-medium text-zinc-900">
                          <span>{client?.name ?? 'Unknown'}</span>
                          {client?.vip && <Sparkles className="h-3.5 w-3.5 text-amber-600" />}
                        </div>
                        <div className="tabular-nums text-xs text-zinc-500">
                          {client?.phone} · {SOURCE_LABELS[appt.source]}
                        </div>
                      </td>
                      <td className="max-w-[240px] px-4 py-3">
                        <p className="truncate font-medium text-zinc-800">
                          {svcNames || 'Custom Service'}
                        </p>
                        {appt.notes && (
                          <p className="truncate text-xs text-zinc-500">{appt.notes}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: stylist?.color ?? '#71717A' }}
                          />
                          <span className="font-medium text-zinc-800">
                            {stylist?.name ?? 'Unassigned'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeBg} ${meta.badgeText}`}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: meta.dotColor }}
                          />
                          {meta.label}
                        </span>
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right font-semibold text-zinc-900 whitespace-nowrap">
                        {currencySymbol}
                        {appt.price.toLocaleString()}
                      </td>
                      {!readOnly && (
                        <td
                          className="px-4 py-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {meta.nextStatus && meta.nextActionLabel ? (
                            <button
                              type="button"
                              onClick={() => onStatusChange(appt.id, meta.nextStatus!)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1F4E46] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#163A34]"
                            >
                              <span>{meta.nextActionLabel}</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          ) : (
                            <span className="text-xs text-zinc-400">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
