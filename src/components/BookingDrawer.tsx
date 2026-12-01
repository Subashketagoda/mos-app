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

    // Use explicitly picked client, or exact-name match, or create a new client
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E2D8] bg-[#FAF9F6] px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              {editingAppointment
                ? 'Edit Booking'
                : isWalkIn
                  ? 'Quick Walk-In'
                  : 'New Booking'}
            </h2>
            <p className="text-xs text-zinc-500">
              {formatTime12h(startTime)} · {date}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Client Name & Optional Phone */}
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Client Name *
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="Type client name (e.g. Nimali)"
                value={clientName}
                onChange={(e) => {
                  setClientName(e.target.value);
                  setSelectedClientId('');
                }}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm font-medium text-zinc-900 focus:border-[#1F4E46] focus:outline-none"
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
                    className="rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-[#1F4E46] hover:bg-[#ECFDF5] hover:text-[#1F4E46]"
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Phone Number (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 077 123 4567"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm focus:border-[#1F4E46] focus:outline-none"
              />
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="tabular-nums w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm focus:border-[#1F4E46] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Time
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="tabular-nums w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm focus:border-[#1F4E46] focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E6E2D8] bg-[#FAF9F6] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="rounded-lg bg-[#1F4E46] px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#163A34] disabled:opacity-60"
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
