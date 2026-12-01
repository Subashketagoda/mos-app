import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Plus, Search, Sparkles, UserPlus, X } from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  BookingSource,
  Client,
  ServiceItem,
  StaffMember,
} from '../types/salon';
import { SOURCE_LABELS } from '../utils/status';
import {
  findBookingConflict,
  findNextAvailableSlot,
  formatDuration,
  formatTime12h,
} from '../utils/time';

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
  ) => Promise<void> | void;
  onQuickCreateClient: (input: { name: string; phone: string; notes: string }) => Promise<Client> | Client;
}

export const BookingDrawer: React.FC<BookingDrawerProps> = ({
  isOpen,
  editingAppointment,
  initialDate,
  initialStaffId,
  initialStartTime,
  isWalkIn = false,
  closeTime,
  currencySymbol: _currencySymbol,
  staff,
  clients,
  services,
  appointments,
  onClose,
  onSave,
  onQuickCreateClient,
}) => {
  const activeStaff = useMemo(() => staff.filter((s) => s.active), [staff]);
  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  const [clientId, setClientId] = useState('');
  const [clientQuery, setClientQuery] = useState('');
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientNotes, setNewClientNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [staffId, setStaffId] = useState(initialStaffId);
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialStartTime);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [price, setPrice] = useState(0);
  const [source, setSource] = useState<BookingSource>(isWalkIn ? 'walk_in' : 'phone');
  const [status, setStatus] = useState<AppointmentStatus>(
    isWalkIn ? 'checked_in' : 'confirmed'
  );
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingAppointment) {
      setClientId(editingAppointment.clientId);
      setStaffId(editingAppointment.staffId);
      setDate(editingAppointment.date);
      setStartTime(editingAppointment.startTime);
      setSelectedServiceIds(editingAppointment.serviceIds);
      setDurationMinutes(editingAppointment.durationMinutes);
      setPrice(editingAppointment.price);
      setSource(editingAppointment.source);
      setStatus(editingAppointment.status);
      setNotes(editingAppointment.notes);
      setShowNewClientForm(false);
      setClientQuery('');
    } else {
      const defaultSvc = activeServices[0];
      setClientId(clients[0]?.id ?? '');
      setStaffId(initialStaffId || activeStaff[0]?.id || '');
      setDate(initialDate);
      setStartTime(initialStartTime);
      setSelectedServiceIds(defaultSvc ? [defaultSvc.id] : []);
      setDurationMinutes(defaultSvc ? defaultSvc.durationMinutes : 60);
      setPrice(defaultSvc ? defaultSvc.price : 0);
      setSource(isWalkIn ? 'walk_in' : 'phone');
      setStatus(isWalkIn ? 'checked_in' : 'confirmed');
      setNotes('');
      setShowNewClientForm(false);
      setClientQuery('');
    }
  }, [
    isOpen,
    editingAppointment,
    initialDate,
    initialStaffId,
    initialStartTime,
    isWalkIn,
    activeStaff,
    activeServices,
    clients,
  ]);

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [clients, clientQuery]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === clientId),
    [clients, clientId]
  );

  const conflict = useMemo(() => {
    if (!staffId || !date || !startTime) return undefined;
    return findBookingConflict(appointments, {
      id: editingAppointment?.id,
      staffId,
      date,
      startTime,
      durationMinutes,
    });
  }, [appointments, editingAppointment?.id, staffId, date, startTime, durationMinutes]);

  const conflictClient = useMemo(
    () => (conflict ? clients.find((c) => c.id === conflict.clientId) : undefined),
    [conflict, clients]
  );

  const nextAvailable = useMemo(() => {
    if (!conflict || !staffId) return null;
    return findNextAvailableSlot(
      appointments,
      staffId,
      date,
      durationMinutes,
      startTime,
      closeTime,
      15
    );
  }, [conflict, appointments, staffId, date, durationMinutes, startTime, closeTime]);

  if (!isOpen) return null;

  const toggleService = (svc: ServiceItem) => {
    setSelectedServiceIds((prev) => {
      const exists = prev.includes(svc.id);
      const next = exists ? prev.filter((id) => id !== svc.id) : [...prev, svc.id];
      const nextSvcs = activeServices.filter((s) => next.includes(s.id));
      const totalDur = nextSvcs.reduce((acc, s) => acc + s.durationMinutes, 0);
      const totalPrice = nextSvcs.reduce((acc, s) => acc + s.price, 0);
      setDurationMinutes(totalDur || 30);
      setPrice(totalPrice);
      return next;
    });
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim()) return;
    const created = await onQuickCreateClient({
      name: newClientName.trim(),
      phone: newClientPhone.trim() || 'No phone',
      notes: newClientNotes.trim(),
    });
    setClientId(created.id);
    setShowNewClientForm(false);
    setNewClientName('');
    setNewClientPhone('');
    setNewClientNotes('');
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    let resolvedClientId = clientId;
    if (showNewClientForm) {
      if (!newClientName.trim()) {
        setFormError('Please enter the new client name.');
        return;
      }
      setSubmitting(true);
      const created = await onQuickCreateClient({
        name: newClientName.trim(),
        phone: newClientPhone.trim() || 'No phone',
        notes: newClientNotes.trim(),
      });
      resolvedClientId = created.id;
      setClientId(created.id);
      setShowNewClientForm(false);
      setNewClientName('');
      setNewClientPhone('');
      setNewClientNotes('');
    }

    if (!resolvedClientId) {
      setFormError('Please select or create a client.');
      setSubmitting(false);
      return;
    }
    if (!staffId) {
      setFormError('Please select a stylist.');
      setSubmitting(false);
      return;
    }

    setSubmitting(true);
    await onSave(
      {
        clientId: resolvedClientId,
        staffId,
        serviceIds: selectedServiceIds,
        date,
        startTime,
        durationMinutes: Math.max(15, Number(durationMinutes) || 30),
        price: Math.max(0, Number(price) || 0),
        status,
        source,
        notes: notes.trim(),
      },
      editingAppointment?.id
    );
    setSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E2D8] bg-[#FAF9F6] px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              {editingAppointment
                ? 'Edit Booking'
                : isWalkIn
                ? 'Quick Walk-In Check-In'
                : 'New Staff Booking'}
            </h2>
            <p className="text-xs text-zinc-500">
              Internal front-desk booking · Instant calendar sync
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
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Client full name *"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Phone (e.g. 077 123 4567)"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Allergies, formula, or preference notes (optional)"
                  value={newClientNotes}
                  onChange={(e) => setNewClientNotes(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCreateClient}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4E46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#163A34]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Save & Select Client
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
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-900 focus:border-[#1F4E46] focus:outline-none"
                >
                  {filteredClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.phone} {c.vip ? '★ VIP' : ''}
                    </option>
                  ))}
                </select>
                {selectedClient?.notes && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <div>
                      <span className="font-semibold">Client Card Note: </span>
                      <span>{selectedClient.notes}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Stylist, Date, Start Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Stylist
              </label>
              <select
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
              >
                {activeStaff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="tabular-nums w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Start Time
              </label>
              <input
                type="time"
                step={900}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="tabular-nums w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
              />
            </div>
          </div>

          {/* Conflict Warning */}
          {conflict && (
            <div className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div>
                  <p className="font-semibold">Double-booking detected</p>
                  <p className="mt-0.5 text-red-800">
                    Overlaps with{' '}
                    <span className="font-semibold">
                      {conflictClient?.name ?? 'another client'}
                    </span>{' '}
                    at {formatTime12h(conflict.startTime)} (
                    {formatDuration(conflict.durationMinutes)}).
                  </p>
                </div>
              </div>
              {nextAvailable && (
                <button
                  type="button"
                  onClick={() => setStartTime(nextAvailable)}
                  className="self-start rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                >
                  Move to next open slot ({formatTime12h(nextAvailable)})
                </button>
              )}
            </div>
          )}

          {/* Services Multi-Select */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Services ({selectedServiceIds.length} selected)
              </label>
              <span className="tabular-nums text-xs font-medium text-zinc-500">
                Est. {formatDuration(durationMinutes)}
              </span>
            </div>
            <div className="grid max-h-52 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-[#E6E2D8] bg-[#FAF9F6] p-2.5 sm:grid-cols-2">
              {activeServices.map((svc) => {
                const selected = selectedServiceIds.includes(svc.id);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => toggleService(svc)}
                    className={`flex items-start justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-all ${
                      selected
                        ? 'border-[#1F4E46] bg-[#ECFDF5] text-[#143630]'
                        : 'border-[#E6E2D8] bg-white text-zinc-800 hover:border-zinc-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{svc.name}</p>
                      <p className="tabular-nums mt-0.5 text-[11px] opacity-75">
                        {formatDuration(svc.durationMinutes)}
                      </p>
                    </div>
                    {selected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1F4E46]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration, Source, Status */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Duration (min)
              </label>
              <input
                type="number"
                min={15}
                step={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="tabular-nums w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as BookingSource)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
              >
                {Object.entries(SOURCE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AppointmentStatus)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
              >
                <option value="confirmed">Confirmed</option>
                <option value="checked_in">Checked In</option>
                <option value="in_chair">In Chair</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Appointment Notes */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-600">
              Staff / Booking Notes
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Requested quiet corner, bring tea, extra 15m for thick hair..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            />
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
