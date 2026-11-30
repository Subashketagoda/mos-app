import React, { useMemo, useState } from 'react';
import { CalendarPlus, Phone, Plus, Search, Sparkles, Star } from 'lucide-react';
import type { Appointment, Client, StaffMember } from '../types/salon';

interface ClientsViewProps {
  clients: Client[];
  appointments: Appointment[];
  staff: StaffMember[];
  currencySymbol: string;
  onAddClient: (input: Omit<Client, 'id' | 'createdAt'>) => void;
  onUpdateClient: (id: string, patch: Partial<Client>) => void;
  onBookClient: (clientId: string, preferredStaffId?: string) => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  appointments,
  staff,
  currencySymbol,
  onAddClient,
  onUpdateClient,
  onBookClient,
}) => {
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredStaffId, setPreferredStaffId] = useState('');
  const [notes, setNotes] = useState('');
  const [vip, setVip] = useState(false);
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState('');

  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);

  const statsByClient = useMemo(() => {
    const map = new Map<string, { visits: number; spend: number; lastDate: string }>();
    for (const a of appointments) {
      if (a.status === 'cancelled' || a.status === 'no_show') continue;
      const cur = map.get(a.clientId) ?? { visits: 0, spend: 0, lastDate: '' };
      cur.visits += 1;
      if (a.status === 'completed') cur.spend += a.price;
      if (!cur.lastDate || a.date > cur.lastDate) cur.lastDate = a.date;
      map.set(a.clientId, cur);
    }
    return map;
  }, [appointments]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q)
    );
  }, [clients, query]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddClient({
      name: name.trim(),
      phone: phone.trim() || 'No phone',
      preferredStaffId: preferredStaffId || undefined,
      notes: notes.trim(),
      vip,
    });
    setName('');
    setPhone('');
    setPreferredStaffId('');
    setNotes('');
    setVip(false);
    setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E2D8] bg-white p-3.5">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients by name, phone, or formula notes..."
            className="w-full rounded-lg border border-zinc-200 bg-[#FAF9F6] py-2 pr-3 pl-9 text-sm focus:border-[#1F4E46] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4E46] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163A34]"
        >
          <Plus className="h-4 w-4" />
          Add Client
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-xl border border-[#D8D3C8] bg-white p-4 shadow-xs"
        >
          <h3 className="text-sm font-semibold text-zinc-900">New Client Card</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Full name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            />
            <input
              type="text"
              placeholder="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            />
            <select
              value={preferredStaffId}
              onChange={(e) => setPreferredStaffId(e.target.value)}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            >
              <option value="">No preferred stylist</option>
              {staff
                .filter((s) => s.active)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    Prefers: {s.name}
                  </option>
                ))}
            </select>
          </div>
          <textarea
            rows={2}
            placeholder="Formula, allergies, drink preference, or styling notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={vip}
                onChange={(e) => setVip(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 accent-[#1F4E46]"
              />
              Mark as VIP Regular
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg border border-zinc-300 px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1F4E46] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#163A34]"
              >
                Save Client
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((c) => {
          const stat = statsByClient.get(c.id) ?? { visits: 0, spend: 0, lastDate: '' };
          const prefStaff = c.preferredStaffId ? staffMap.get(c.preferredStaffId) : undefined;
          const isEditingNote = editingNotesId === c.id;

          return (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-xl border border-[#E6E2D8] bg-white p-4 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-base font-semibold text-zinc-900">{c.name}</h3>
                      {c.vip && <Sparkles className="h-4 w-4 text-amber-600" />}
                    </div>
                    <p className="tabular-nums mt-0.5 flex items-center gap-1 text-xs text-zinc-500">
                      <Phone className="h-3 w-3" />
                      {c.phone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateClient(c.id, { vip: !c.vip })}
                    title={c.vip ? 'Remove VIP status' : 'Mark as VIP'}
                    className={`rounded-lg p-1.5 transition-colors ${
                      c.vip
                        ? 'bg-amber-50 text-amber-600'
                        : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600'
                    }`}
                  >
                    <Star className="h-4 w-4" fill={c.vip ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-[#FAF9F6] px-3 py-2 text-center text-xs">
                  <div>
                    <p className="text-zinc-500">Bookings</p>
                    <p className="tabular-nums font-semibold text-zinc-900">{stat.visits}</p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Spent</p>
                    <p className="tabular-nums font-semibold text-zinc-900">
                      {currencySymbol}
                      {stat.spend.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Preferred</p>
                    <p className="truncate font-semibold text-zinc-900">
                      {prefStaff ? prefStaff.name.split(' ')[0] : 'Any'}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  {isEditingNote ? (
                    <div className="space-y-1.5">
                      <textarea
                        rows={2}
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs focus:border-[#1F4E46] focus:outline-none"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingNotesId(null)}
                          className="rounded px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-100"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateClient(c.id, { notes: draftNotes.trim() });
                            setEditingNotesId(null);
                          }}
                          className="rounded bg-[#1F4E46] px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Save Note
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNotesId(c.id);
                        setDraftNotes(c.notes);
                      }}
                      className="w-full rounded-lg border border-dashed border-[#D8D3C8] px-3 py-2 text-left text-xs text-zinc-600 hover:border-[#1F4E46] hover:bg-[#FAF9F6]"
                    >
                      {c.notes ? (
                        <span>{c.notes}</span>
                      ) : (
                        <span className="text-zinc-400">+ Add formula or allergy note...</span>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onBookClient(c.id, c.preferredStaffId)}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#1F4E46]/30 bg-[#ECFDF5]/60 px-3 py-2 text-xs font-semibold text-[#1F4E46] transition-colors hover:bg-[#1F4E46] hover:text-white"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Book Appointment
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
