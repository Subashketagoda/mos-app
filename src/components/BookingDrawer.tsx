import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, UserPlus, X } from 'lucide-react';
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

  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialStartTime);
  const [clientQuery, setClientQuery] = useState('');

  // Quick inline client creation
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingAppointment) {
      setClientId(editingAppointment.clientId);
      setDate(editingAppointment.date);
      setStartTime(editingAppointment.startTime);
      setShowNewClientForm(false);
    } else {
      setClientId(clients[0]?.id ?? '');
      setDate(initialDate);
      setStartTime(initialStartTime);
      setShowNewClientForm(clients.length === 0);
    }
    setClientQuery('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingAppointment, initialDate, initialStartTime]);

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [clients, clientQuery]);

  if (!isOpen) return null;

  const resolvedStaffId =
    editingAppointment?.staffId || initialStaffId || activeStaff[0]?.id || staff[0]?.id || '';

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim()) return;
    setFormError(null);
    const created = await onQuickCreateClient({
      name: newClientName.trim(),
      phone: newClientPhone.trim() || 'No phone',
      notes: '',
    });
    if (!created) {
      setFormError('Could not save client. Check your connection or Admin login.');
      return;
    }
    setClientId(created.id);
    setShowNewClientForm(false);
    setNewClientName('');
    setNewClientPhone('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    let resolvedClientId = clientId;
    if (showNewClientForm) {
      if (!newClientName.trim()) {
        setFormError('Please enter the client name.');
        return;
      }
      setSubmitting(true);
      const created = await onQuickCreateClient({
        name: newClientName.trim(),
        phone: newClientPhone.trim() || 'No phone',
        notes: '',
      });
      if (!created) {
        setSubmitting(false);
        setFormError('Could not save client. Check your connection or Admin login.');
        return;
      }
      resolvedClientId = created.id;
      setClientId(created.id);
      setShowNewClientForm(false);
      setNewClientName('');
      setNewClientPhone('');
    }

    if (!resolvedClientId) {
      setFormError('Please select or enter a client.');
      setSubmitting(false);
      return;
    }

    if (!resolvedStaffId) {
      setFormError('Please add at least one active staff member in Staff & Settings.');
      setSubmitting(false);
      return;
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

    setSubmitting(true);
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
          {/* Client Selection */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Client
              </label>
              <button
                type="button"
                onClick={() => setShowNewClientForm((v) => !v)}
                className="flex items-center gap-1 text-xs font-semibold text-[#1F4E46] hover:underline"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {showNewClientForm ? 'Select existing client' : 'New client'}
              </button>
            </div>

            {showNewClientForm ? (
              <div className="space-y-2.5 rounded-xl border border-[#D8D3C8] bg-[#FAF9F6] p-3.5">
                <input
                  type="text"
                  autoFocus
                  placeholder="Client name *"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm focus:border-[#1F4E46] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Phone number (optional)"
                  value={newClientPhone}
                  onChange={(e) => setNewClientPhone(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm focus:border-[#1F4E46] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCreateClient}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4E46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#163A34]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Save Client
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    placeholder="Search client by name or phone..."
                    value={clientQuery}
                    onChange={(e) => setClientQuery(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-[#1F4E46] focus:outline-none"
                  />
                </div>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm font-medium text-zinc-900 focus:border-[#1F4E46] focus:outline-none"
                >
                  {filteredClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.phone ? `— ${c.phone}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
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
