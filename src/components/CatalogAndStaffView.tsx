import React, { useRef, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  SalonSettings,
  SalonState,
  ServiceItem,
  StaffMember,
  UserRole,
  UserRoleEntry,
} from '../types/salon';
import { formatDuration, formatTime12h } from '../utils/time';

interface ServicesViewProps {
  services: ServiceItem[];
  currencySymbol: string;
  onAddService: (input: Omit<ServiceItem, 'id'>) => void;
  onUpdateService: (id: string, patch: Partial<ServiceItem>) => void;
}

const CATEGORIES: ServiceItem['category'][] = [
  'Hair',
  'Color & Treatment',
  'Beard & Grooming',
  'Skin & Nails',
  'Bridal',
];

export const ServicesView: React.FC<ServicesViewProps> = ({
  services,
  currencySymbol,
  onAddService,
  onUpdateService,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ServiceItem['category']>('Hair');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [price, setPrice] = useState(3500);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddService({
      name: name.trim(),
      category,
      durationMinutes: Math.max(15, Number(durationMinutes) || 30),
      price: Math.max(0, Number(price) || 0),
      active: true,
    });
    setName('');
    setDurationMinutes(60);
    setPrice(3500);
    setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-[#111114] p-4">
        <div>
          <h2 className="text-base font-semibold text-white">Service Menu & Durations</h2>
          <p className="text-xs text-zinc-400">
            Active services appear in the front-desk booking drawer.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          Add Service
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-700 bg-[#111114] p-4 sm:grid-cols-5"
        >
          <input
            type="text"
            required
            placeholder="Service name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sm:col-span-2 rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ServiceItem['category'])}
            className="rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={15}
            step={15}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            placeholder="Mins"
            className="tabular-nums rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              step={100}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              placeholder="Price"
              className="tabular-nums w-full rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Save
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#111114] shadow-xs">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-[#18181B] text-xs font-semibold text-zinc-400">
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Duration</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {services.map((svc) => (
              <tr key={svc.id} className={!svc.active ? 'opacity-55' : ''}>
                <td className="px-4 py-3 font-medium text-white">{svc.name}</td>
                <td className="px-4 py-3 text-xs text-zinc-400">{svc.category}</td>
                <td className="tabular-nums px-4 py-3 text-zinc-300">
                  {formatDuration(svc.durationMinutes)}
                </td>
                <td className="tabular-nums px-4 py-3 text-right font-semibold text-white">
                  {currencySymbol}
                  {svc.price.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => onUpdateService(svc.id, { active: !svc.active })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      svc.active
                        ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-100'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-200'
                    }`}
                  >
                    {svc.active ? 'Active' : 'Paused'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface StaffAndSettingsViewProps {
  state: SalonState;
  isCloud: boolean;
  userRoles: UserRoleEntry[];
  onSetUserRole: (email: string, role: UserRole) => void;
  onRemoveUserRole: (email: string) => void;
  onCreateStaffLogin: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; needsEmailConfirm?: boolean }>;
  onAddStaff: (input: Omit<StaffMember, 'id'>) => void;
  onUpdateStaff: (id: string, patch: Partial<StaffMember>) => void;
  onDeleteStaff: (id: string) => void;
  onUpdateSettings: (patch: Partial<SalonSettings>) => void;
  onResetDemo: () => void;
  onImportState: (next: SalonState) => void;
}

const STAFF_COLORS = ['#1F4E46', '#2B5B84', '#7C4D3A', '#5B4B8A', '#8C3B58', '#2F6F4E'];

export const StaffAndSettingsView: React.FC<StaffAndSettingsViewProps> = ({
  state,
  isCloud,
  userRoles,
  onSetUserRole,
  onRemoveUserRole,
  onCreateStaffLogin,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onUpdateSettings,
  onResetDemo,
  onImportState,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('Stylist');
  const [specialty, setSpecialty] = useState('');
  const [shiftStart, setShiftStart] = useState('09:00');
  const [shiftEnd, setShiftEnd] = useState('18:30');
  const [color, setColor] = useState(STAFF_COLORS[0]);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingStaff, setSavingStaff] = useState(false);
  const [staffFormError, setStaffFormError] = useState<string | null>(null);
  const [accessEmail, setAccessEmail] = useState('');
  const [accessRole, setAccessRole] = useState<UserRole>('staff');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const openAddForm = () => {
    setEditingId(null);
    setName('');
    setRole('Stylist');
    setSpecialty('');
    setShiftStart('09:00');
    setShiftEnd('18:30');
    setColor(STAFF_COLORS[0]);
    setLoginEmail('');
    setLoginPassword('');
    setStaffFormError(null);
    setShowAdd((v) => !v);
  };

  const startEditStaff = (member: StaffMember) => {
    setShowAdd(true);
    setEditingId(member.id);
    setName(member.name);
    setRole(member.role);
    setSpecialty(member.specialty);
    setShiftStart(member.shiftStart);
    setShiftEnd(member.shiftEnd);
    setColor(member.color);
    setLoginEmail('');
    setLoginPassword('');
    setStaffFormError(null);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setStaffFormError(null);

    if (!editingId && isCloud && (loginEmail.trim() || loginPassword)) {
      if (!loginEmail.trim()) {
        setStaffFormError('Enter a login email for this staff member.');
        return;
      }
      if (loginPassword.length < 6) {
        setStaffFormError('Password must be at least 6 characters.');
        return;
      }
      setSavingStaff(true);
      const res = await onCreateStaffLogin(loginEmail.trim(), loginPassword);
      setSavingStaff(false);
      if (!res.ok) {
        setStaffFormError(res.error ?? 'Could not create staff login.');
        return;
      }
    }

    const payload = {
      name: name.trim(),
      role: role.trim() || 'Stylist',
      specialty: specialty.trim() || 'General Hair & Care',
      color,
      shiftStart,
      shiftEnd,
    };
    if (editingId) {
      onUpdateStaff(editingId, payload);
    } else {
      onAddStaff({ ...payload, active: true });
    }
    setEditingId(null);
    setName('');
    setSpecialty('');
    setLoginEmail('');
    setLoginPassword('');
    setShowAdd(false);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `salon-desk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as SalonState;
        if (parsed && parsed.settings && Array.isArray(parsed.appointments)) {
          onImportState(parsed);
        }
      } catch {
        // Ignore invalid JSON
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Staff Roster */}
      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-[#111114] p-4">
          <div>
            <h2 className="text-base font-semibold text-white">Staff Roster & Shifts</h2>
            <p className="text-xs text-zinc-400">
              Active staff appear as columns on the Daily Schedule timeline.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            Add Staff
          </button>
        </div>

        {showAdd && (
          <form
            onSubmit={handleSaveStaff}
            className="space-y-3 rounded-xl border border-zinc-700 bg-[#111114] p-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                {editingId ? 'Edit Staff Member' : 'New Staff Member'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAdd(false);
                  setEditingId(null);
                }}
                className="text-xs font-medium text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
              <input
                type="text"
                required
                placeholder="Staff name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Role (e.g. Senior Stylist)"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Specialty (e.g. Balayage, Cuts)"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
              />
              <div className="flex items-center gap-2">
                {STAFF_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      color === c ? 'scale-110 border-zinc-900' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                    title={`Color ${c}`}
                  />
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span>Shift:</span>
                <input
                  type="time"
                  value={shiftStart}
                  onChange={(e) => setShiftStart(e.target.value)}
                  className="tabular-nums rounded-lg border border-zinc-700 bg-[#18181B] text-white px-2.5 py-1.5 text-xs focus:border-[#1F4E46] focus:outline-none"
                />
                <span>to</span>
                <input
                  type="time"
                  value={shiftEnd}
                  onChange={(e) => setShiftEnd(e.target.value)}
                  className="tabular-nums rounded-lg border border-zinc-700 bg-[#18181B] text-white px-2.5 py-1.5 text-xs focus:border-[#1F4E46] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingStaff}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                {savingStaff
                  ? 'Creating...'
                  : editingId
                    ? 'Save Changes'
                    : 'Add Staff Member'}
              </button>
            </div>

            {!editingId && isCloud && (
              <div className="rounded-lg border border-zinc-800 bg-[#18181B] p-3 space-y-2">
                <p className="text-xs font-semibold text-zinc-300">
                  Staff App Login (View-Only Account — optional)
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Login email (e.g. nimali@mosphere.lk)"
                    className="rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
                  />
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Password (min 6 chars)"
                      className="w-full rounded-lg border border-zinc-700 bg-[#18181B] text-white py-2 pr-9 pl-3 text-sm focus:border-[#1F4E46] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute top-2.5 right-2.5 text-zinc-400 hover:text-zinc-300"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {staffFormError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {staffFormError}
              </div>
            )}
          </form>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {state.staff.map((member) => {
            const hasBookings = state.appointments.some((a) => a.staffId === member.id);
            return (
              <div
                key={member.id}
                className={`flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-[#111114] p-4 ${
                  !member.active ? 'opacity-60' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                    style={{ backgroundColor: member.color }}
                  >
                    {member.name
                      .split(' ')
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{member.name}</p>
                    <p className="truncate text-xs text-zinc-400">
                      {member.role} · {member.specialty}
                    </p>
                    <p className="tabular-nums mt-0.5 text-xs font-medium text-zinc-300">
                      Shift: {formatTime12h(member.shiftStart)} – {formatTime12h(member.shiftEnd)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEditStaff(member)}
                    title="Edit staff"
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  {!hasBookings && (
                    <button
                      type="button"
                      onClick={() => onDeleteStaff(member.id)}
                      title="Delete staff"
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onUpdateStaff(member.id, { active: !member.active })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      member.active
                        ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-100'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-200'
                    }`}
                  >
                    {member.active ? 'On Duty' : 'Off Duty'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Desk Settings & Backup */}
      <div className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Desk Settings & Data Backup</h2>
          <p className="text-xs text-zinc-400">
            All data is saved locally on this device. Export a JSON backup anytime.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-400">Salon Name</label>
            <input
              type="text"
              value={state.settings.salonName}
              onChange={(e) => onUpdateSettings({ salonName: e.target.value })}
              className="w-full rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-400">
              Currency Prefix
            </label>
            <input
              type="text"
              value={state.settings.currencySymbol}
              onChange={(e) => onUpdateSettings({ currencySymbol: e.target.value })}
              className="w-full rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-400">Open Time</label>
            <input
              type="time"
              value={state.settings.openTime}
              onChange={(e) => onUpdateSettings({ openTime: e.target.value })}
              className="tabular-nums w-full rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-400">Close Time</label>
            <input
              type="time"
              value={state.settings.closeTime}
              onChange={(e) => onUpdateSettings({ closeTime: e.target.value })}
              className="tabular-nums w-full rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Backup (.json)
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-50"
          >
            <Upload className="h-3.5 w-3.5" />
            Import Backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/60 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100/70"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        </div>
      </div>

      {/* App Login Roles (Admin vs Staff View-Only) */}
      <div className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1F4E46]" />
          <div>
            <h2 className="text-base font-semibold text-white">
              App Login Roles (Admin vs Staff View-Only)
            </h2>
            <p className="text-xs text-zinc-400">
              <strong>Admin</strong> can add/edit bookings, clients, services & settings.{' '}
              <strong>Staff</strong> can only view bookings. Any login email not listed as Admin
              defaults to Staff (View-Only).
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!accessEmail.trim()) return;
            onSetUserRole(accessEmail, accessRole);
            setAccessEmail('');
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            type="email"
            required
            value={accessEmail}
            onChange={(e) => setAccessEmail(e.target.value)}
            placeholder="Login email (e.g. stylist@mosphere.lk)"
            className="min-w-[220px] flex-1 rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
          />
          <select
            value={accessRole}
            onChange={(e) => setAccessRole(e.target.value as UserRole)}
            className="rounded-lg border border-zinc-700 bg-[#18181B] text-white px-3 py-2 text-sm font-medium focus:border-[#1F4E46] focus:outline-none"
          >
            <option value="staff">Staff (View-Only)</option>
            <option value="admin">Admin (Full Access)</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Save Role
          </button>
        </form>

        {userRoles.length > 0 && (
          <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
            {userRoles.map((entry) => (
              <div
                key={entry.email}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
              >
                <span className="font-medium text-zinc-200">{entry.email}</span>
                <div className="flex items-center gap-2">
                  <select
                    value={entry.role}
                    onChange={(e) => onSetUserRole(entry.email, e.target.value as UserRole)}
                    className={`rounded-md border px-2 py-1 text-xs font-semibold ${
                      entry.role === 'admin'
                        ? 'border-emerald-200 bg-emerald-500/15 text-emerald-300'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-300'
                    }`}
                  >
                    <option value="staff">Staff (View-Only)</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onRemoveUserRole(entry.email)}
                    className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                    title="Remove role entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
