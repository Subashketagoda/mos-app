import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  BookingSource,
  Client,
  ServiceItem,
  StaffMember,
} from '../types/salon';
import { formatTime12h } from '../utils/time';

interface BookingDrawerProps {
  isOpen: boolean;
  editingAppointment?: Appointment | null;
  initialDate: string;
  initialStaffId: string;
  initialStartTime: string;
  isWalkIn?: boolean;
  openTime: string;
  closeTime: string;
  currencySymbol: string;
  staff: StaffMember[];
  clients: Client[];
  services: ServiceItem[];
  appointments: Appointment[];
  onClose: () => void;
  onSave: (
    payload: Omit<Appointment, 'id' | 'createdAt' | 'updatedAt'>,
    editingId?: string
  ) => Promise<boolean> | boolean;
  onQuickCreateClient: (input: {
    name: string;
    phone: string;
    notes: string;
  }) => Promise<Client | null> | Client | null;
}

export const BookingDrawer: React.FC<BookingDrawerProps> = ({
  isOpen,
  editingAppointment,
  initialDate,
  initialStaffId,
  initialStartTime,
  isWalkIn = false,
  staff,
  clients,
  onClose,
  onSave,
  onQuickCreateClient,
}) => {
  const activeStaff = useMemo(() => staff.filter((s) => s.active), [staff]);

  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialStartTime);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingAppointment) {
      const existing = clients.find((c) => c.id === editingAppointment.clientId);
      setSelectedClientId(editingAppointment.clientId);
      setClientName(existing?.name ?? '');
      setClientPhone(existing?.phone && existing.phone !== 'No phone' ? existing.phone : '');
      setDate(editingAppointment.date);
      setStartTime(editingAppointment.startTime);
    } else {
      setSelectedClientId('');
      setClientName('');
      setClientPhone('');
      setDate(initialDate);
      setStartTime(initialStartTime);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingAppointment, initialDate, initialStartTime]);

  const matchingClients = useMemo(() => {
    const q = clientName.trim().toLowerCase();
    if (!q) return clients.slice(0, 5);
    return clients
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [clients, clientName]);

  if (!isOpen) return null;

  const resolvedStaffId =
    editingAppointment?.staffId || initialStaffId || activeStaff[0]?.id || staff[0]?.id || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = clientName.trim();
    if (!trimmedName) {
      setFormError('Please enter the client name.');
      return;
    }

    if (!resolvedStaffId) {
      setFormError('Please add at least one active staff member in Staff & Settings.');
      return;
    }

    setSubmitting(true);

    let resolvedClientId = selectedClientId;
    if (!resolvedClientId) {
      const exactMatch = clients.find(
        (c) => c.name.trim().toLowerCase() === trimmedName.toLowerCase()
      );
      if (exactMatch) {
        resolvedClientId = exactMatch.id;
      } else {
        const created = await onQuickCreateClient({
          name: trimmedName,
          phone: clientPhone.trim() || 'No phone',
          notes: '',
        });
        if (!created) {
          setSubmitting(false);
          setFormError('Could not save client. Make sure you are signed in as Admin.');
          return;
        }
        resolvedClientId = created.id;
      }
    }

    const defaultStatus: AppointmentStatus = editingAppointment
      ? editingAppointment.status
      : isWalkIn
        ? 'checked_in'
        : 'confirmed';

    const defaultSource: BookingSource = editingAppointment
      ? editingAppointment.source
      : isWalkIn
        ? 'walk_in'
        : 'phone';

    const ok = await onSave(
      {
        clientId: resolvedClientId,
        staffId: resolvedStaffId,
        serviceIds: editingAppointment?.serviceIds ?? [],
        date,
        startTime,
        durationMinutes: editingAppointment?.durationMinutes ?? 60,
        price: editingAppointment?.price ?? 0,
        status: defaultStatus,
        source: defaultSource,
        notes: editingAppointment?.notes ?? '',
      },
      editingAppointment?.id
    );
    setSubmitting(false);
    if (ok) {
      onClose();
    } else {
      setFormError('Booking could not be saved. Make sure you are signed in as Admin.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-stretch sm:justify-end">
      <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-zinc-800 bg-[#111114] shadow-2xl sm:h-full sm:max-h-none sm:max-w-md sm:rounded-none sm:border-t-0 sm:border-l">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 bg-[#18181B] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              {editingAppointment
                ? 'Edit Booking'
                : isWalkIn
                  ? 'Quick Walk-In'
                  : 'New Booking'}
            </h2>
            <p className="text-xs text-zinc-400">
              {formatTime12h(startTime)} · {date}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Client Name & Optional Phone */}
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Client Name *
              </label>
              <input
                type="text"
                required
                placeholder="Type client name (e.g. Nimali)"
                value={clientName}
                onChange={(e) => {
                  setClientName(e.target.value);
                  setSelectedClientId('');
                }}
                className="w-full min-w-0 rounded-xl border border-zinc-700 bg-[#18181B] px-3.5 py-2.5 text-sm font-medium text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {matchingClients.length > 0 && !selectedClientId && (
              <div className="flex flex-wrap gap-1.5">
                {matchingClients.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedClientId(c.id);
                      setClientName(c.name);
                      setClientPhone(c.phone !== 'No phone' ? c.phone : '');
                    }}
                    className="rounded-lg border border-zinc-700 bg-[#18181B] px-2.5 py-1 text-xs font-medium text-zinc-300 hover:border-emerald-500/60 hover:bg-emerald-500/15 hover:text-emerald-300"
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Phone Number (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 077 123 4567"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-[#18181B] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="tabular-nums block w-full min-w-0 rounded-xl border border-zinc-700 bg-[#18181B] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Time
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="tabular-nums block w-full min-w-0 rounded-xl border border-zinc-700 bg-[#18181B] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300">
              {formError}
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-zinc-800 bg-[#18181B] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-500 disabled:opacity-60"
          >
            {submitting
              ? 'Saving...'
              : editingAppointment
                ? 'Save Changes'
                : 'Confirm Booking'}
          </button>
        </div>
      </div>
    </div>
  );
};
