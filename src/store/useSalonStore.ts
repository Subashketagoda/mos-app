import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { createSeedState } from '../data/seed';
import { getSupabaseClient } from '../lib/supabase';
import type {
  Appointment,
  AppointmentStatus,
  Client,
  RequestStatus,
  SalonSettings,
  SalonState,
  ServiceItem,
  StaffMember,
  StaffRequest,
  StockItem,
  UserRole,
  UserRoleEntry,
} from '../types/salon';
import { getTodayISO } from '../utils/time';

const STORAGE_KEY = 'mosphere_staff_desk_v1';

function loadLocalState(): SalonState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SalonState;
      if (parsed && parsed.settings && Array.isArray(parsed.appointments)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed state
  }
  return createSeedState();
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// Row <-> Domain mappers for Supabase Postgres snake_case columns
function mapStaffRow(r: Record<string, unknown>): StaffMember {
  return {
    id: String(r.id),
    name: String(r.name),
    role: String(r.role),
    specialty: String(r.specialty ?? ''),
    color: String(r.color ?? '#1F4E46'),
    shiftStart: String(r.shift_start ?? '09:00'),
    shiftEnd: String(r.shift_end ?? '18:30'),
    active: Boolean(r.active ?? true),
  };
}

function mapServiceRow(r: Record<string, unknown>): ServiceItem {
  return {
    id: String(r.id),
    name: String(r.name),
    category: r.category as ServiceItem['category'],
    durationMinutes: Number(r.duration_minutes ?? 60),
    price: Number(r.price ?? 0),
    active: Boolean(r.active ?? true),
  };
}

function mapClientRow(r: Record<string, unknown>): Client {
  return {
    id: String(r.id),
    name: String(r.name),
    phone: String(r.phone ?? ''),
    email: r.email ? String(r.email) : undefined,
    preferredStaffId: r.preferred_staff_id ? String(r.preferred_staff_id) : undefined,
    notes: String(r.notes ?? ''),
    vip: Boolean(r.vip ?? false),
    createdAt: String(r.created_at ?? getTodayISO()),
  };
}

function mapAppointmentRow(r: Record<string, unknown>): Appointment {
  return {
    id: String(r.id),
    clientId: String(r.client_id),
    staffId: String(r.staff_id),
    serviceIds: Array.isArray(r.service_ids) ? r.service_ids.map(String) : [],
    date: String(r.date),
    startTime: String(r.start_time),
    durationMinutes: Number(r.duration_minutes ?? 60),
    price: Number(r.price ?? 0),
    status: r.status as AppointmentStatus,
    source: r.source as Appointment['source'],
    notes: String(r.notes ?? ''),
    createdAt: String(r.created_at ?? ''),
    updatedAt: String(r.updated_at ?? ''),
  };
}

function mapSettingsRow(r: Record<string, unknown>): SalonSettings {
  return {
    salonName: String(r.salon_name ?? 'Mosphere'),
    currencySymbol: String(r.currency_symbol ?? 'Rs. '),
    openTime: String(r.open_time ?? '08:30'),
    closeTime: String(r.close_time ?? '20:00'),
    slotStepMinutes: Number(r.slot_step_minutes ?? 15),
    activeStaffDeskName: String(r.active_staff_desk_name ?? 'Front Desk'),
  };
}

function mapRequestRow(r: Record<string, unknown>): StaffRequest {
  return {
    id: String(r.id),
    staffName: String(r.staff_name ?? ''),
    type: r.type === 'advance' ? 'advance' : 'day_off',
    requestDate: String(r.request_date ?? ''),
    amount: r.amount !== null && r.amount !== undefined ? Number(r.amount) : undefined,
    reason: String(r.reason ?? ''),
    status: (r.status as RequestStatus) ?? 'pending',
    createdAt: String(r.created_at ?? ''),
  };
}

function mapStockRow(r: Record<string, unknown>): StockItem {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    category: String(r.category ?? 'General'),
    quantity: Number(r.quantity ?? 0),
    unit: String(r.unit ?? 'pcs'),
    minLevel: Number(r.min_level ?? 2),
    updatedAt: String(r.updated_at ?? ''),
  };
}

export function useSalonStore(session: Session | null, staffViewerName: string | null = null) {
  const supabase = getSupabaseClient();
  const isCloud = Boolean(supabase && (session || staffViewerName));

  const [state, setState] = useState<SalonState>(loadLocalState);
  const [userRoles, setUserRoles] = useState<UserRoleEntry[]>([]);
  const [localRole, setLocalRole] = useState<UserRole>('admin');
  const [rolesReady, setRolesReady] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Save to localStorage only in local mode
  useEffect(() => {
    if (isCloud) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, isCloud]);

  const fetchCloudState = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!supabase || (!session && !staffViewerName)) return;
      const silent = Boolean(opts?.silent);
      if (!silent) {
        setSyncing(true);
        setSyncError(null);
      }
      try {
        const [
          settingsRes,
          staffRes,
          servicesRes,
          clientsRes,
          apptsRes,
          rolesRes,
          requestsRes,
          stockRes,
        ] = await Promise.all([
          supabase.from('salon_settings').select('*').eq('id', 'default').maybeSingle(),
          supabase.from('staff').select('*').order('name'),
          supabase.from('services').select('*').order('category'),
          supabase.from('clients').select('*').order('name'),
          supabase.from('appointments').select('*').order('date').order('start_time'),
          session
            ? supabase.from('user_roles').select('*').order('email')
            : Promise.resolve({ data: null, error: null }),
          supabase.from('staff_requests').select('*').order('created_at', { ascending: false }),
          supabase.from('stock_items').select('*').order('name'),
        ]);

        const firstErr =
          settingsRes.error ||
          staffRes.error ||
          servicesRes.error ||
          clientsRes.error ||
          apptsRes.error;
        if (firstErr) throw firstErr;

        if (stockRes.error) {
          setSyncError(
            `Stock sync failed: ${stockRes.error.message}. Run supabase/schema.sql in Supabase SQL Editor.`
          );
        }

        // Handle user_roles table (only when authenticated)
        if (session && !rolesRes.error) {
          const mappedRoles: UserRoleEntry[] = (rolesRes.data ?? []).map((r) => ({
            email: String(r.email).toLowerCase(),
            role: r.role === 'admin' ? 'admin' : 'staff',
          }));

          const myEmail = session.user.email?.toLowerCase();
          if (mappedRoles.length === 0 && myEmail) {
            // First user on a fresh database becomes Admin automatically
            await supabase.from('user_roles').upsert({ email: myEmail, role: 'admin' });
            setUserRoles([{ email: myEmail, role: 'admin' }]);
          } else {
            setUserRoles(mappedRoles);
          }
          setRolesReady(true);
        } else {
          setRolesReady(Boolean(staffViewerName));
        }

        // Auto-register staff member by name when Staff logs in without password
        let loadedStaff = (staffRes.data ?? []).map(mapStaffRow);
        if (!session && staffViewerName) {
          const cleanName = staffViewerName.trim();
          const exists = loadedStaff.some(
            (s) => s.name.trim().toLowerCase() === cleanName.toLowerCase()
          );
          if (cleanName && !exists) {
            const palette = ['#1F4E46', '#2B5B84', '#7C4D3A', '#5B4B8A', '#8C3B58', '#2F6F4E'];
            const newMember: StaffMember = {
              id: makeId('st'),
              name: cleanName,
              role: 'Staff',
              specialty: '',
              color: palette[loadedStaff.length % palette.length],
              shiftStart: '09:00',
              shiftEnd: '18:30',
              active: true,
            };
            const { error: insertErr } = await supabase.from('staff').insert({
              id: newMember.id,
              name: newMember.name,
              role: newMember.role,
              specialty: newMember.specialty,
              color: newMember.color,
              shift_start: newMember.shiftStart,
              shift_end: newMember.shiftEnd,
              active: newMember.active,
            });
            if (!insertErr) {
              loadedStaff = [...loadedStaff, newMember];
            }
          }
        }

        const fallback = createSeedState();
        setState((prev) => ({
          settings: settingsRes.data ? mapSettingsRow(settingsRes.data) : fallback.settings,
          staff: loadedStaff,
          services: (servicesRes.data ?? []).map(mapServiceRow),
          clients: (clientsRes.data ?? []).map(mapClientRow),
          appointments: (apptsRes.data ?? []).map(mapAppointmentRow),
          requests: !requestsRes.error ? (requestsRes.data ?? []).map(mapRequestRow) : prev.requests,
          stock: !stockRes.error ? (stockRes.data ?? []).map(mapStockRow) : prev.stock,
        }));
      } catch (err) {
        if (!silent) {
          setSyncError(err instanceof Error ? err.message : 'Failed to sync with Supabase');
        }
      } finally {
        if (!silent) {
          setSyncing(false);
        }
      }
    },
    [supabase, session, staffViewerName]
  );

  // Initial load + Realtime + focus/visibility + polling fallback in Cloud mode
  useEffect(() => {
    if (!supabase || (!session && !staffViewerName)) return;
    void fetchCloudState();

    const triggerSilentSync = () => {
      void fetchCloudState({ silent: true });
    };

    const channel = supabase
      .channel('mosphere-staff-desk-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, triggerSilentSync)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'clients' }, triggerSilentSync)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'staff' }, triggerSilentSync)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'services' }, triggerSilentSync)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'salon_settings' }, triggerSilentSync)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_roles' }, triggerSilentSync)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'staff_requests' }, triggerSilentSync)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_items' }, triggerSilentSync)
      .subscribe();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerSilentSync();
      }
    };

    window.addEventListener('focus', triggerSilentSync);
    document.addEventListener('visibilitychange', handleVisibility);
    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        triggerSilentSync();
      }
    }, 8000);

    return () => {
      window.removeEventListener('focus', triggerSilentSync);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(pollTimer);
      supabase.removeChannel(channel);
    };
  }, [supabase, session, staffViewerName, fetchCloudState]);

  const addAppointment = async (
    input: Omit<Appointment, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Appointment | null> => {
    const nowIso = new Date().toISOString();
    const created: Appointment = {
      ...input,
      id: makeId('ap'),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setState((prev) => ({
      ...prev,
      appointments: [...prev.appointments, created],
    }));

    if (isCloud && supabase) {
      const { error } = await supabase.from('appointments').insert({
        id: created.id,
        client_id: created.clientId,
        staff_id: created.staffId,
        service_ids: created.serviceIds,
        date: created.date,
        start_time: created.startTime,
        duration_minutes: created.durationMinutes,
        price: created.price,
        status: created.status,
        source: created.source,
        notes: created.notes,
        created_at: created.createdAt,
        updated_at: created.updatedAt,
      });
      if (error) {
        setSyncError(`Booking save failed: ${error.message}`);
        setState((prev) => ({
          ...prev,
          appointments: prev.appointments.filter((a) => a.id !== created.id),
        }));
        return null;
      }
      setSyncError(null);
    }
    return created;
  };

  const updateAppointment = async (id: string, patch: Partial<Appointment>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((appt) =>
        appt.id === id ? { ...appt, ...patch, updatedAt: nowIso } : appt
      ),
    }));

    if (isCloud && supabase) {
      const dbPatch: Record<string, unknown> = { updated_at: nowIso };
      if (patch.clientId !== undefined) dbPatch.client_id = patch.clientId;
      if (patch.staffId !== undefined) dbPatch.staff_id = patch.staffId;
      if (patch.serviceIds !== undefined) dbPatch.service_ids = patch.serviceIds;
      if (patch.date !== undefined) dbPatch.date = patch.date;
      if (patch.startTime !== undefined) dbPatch.start_time = patch.startTime;
      if (patch.durationMinutes !== undefined) dbPatch.duration_minutes = patch.durationMinutes;
      if (patch.price !== undefined) dbPatch.price = patch.price;
      if (patch.status !== undefined) dbPatch.status = patch.status;
      if (patch.source !== undefined) dbPatch.source = patch.source;
      if (patch.notes !== undefined) dbPatch.notes = patch.notes;
      const { error } = await supabase.from('appointments').update(dbPatch).eq('id', id);
      if (error) setSyncError(`Booking update failed: ${error.message}`);
    }
  };

  const setAppointmentStatus = (id: string, status: AppointmentStatus) => {
    void updateAppointment(id, { status });
  };

  const deleteAppointment = async (id: string) => {
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.filter((appt) => appt.id !== id),
    }));
    if (isCloud && supabase) {
      const { error } = await supabase.from('appointments').delete().eq('id', id);
      if (error) setSyncError(`Booking delete failed: ${error.message}`);
    }
  };

  const addClient = async (input: Omit<Client, 'id' | 'createdAt'>): Promise<Client | null> => {
    const created: Client = {
      ...input,
      id: makeId('cl'),
      createdAt: getTodayISO(),
    };
    setState((prev) => ({
      ...prev,
      clients: [created, ...prev.clients],
    }));

    if (isCloud && supabase) {
      const { error } = await supabase.from('clients').insert({
        id: created.id,
        name: created.name,
        phone: created.phone,
        email: created.email ?? null,
        preferred_staff_id: created.preferredStaffId ?? null,
        notes: created.notes,
        vip: created.vip,
        created_at: created.createdAt,
      });
      if (error) {
        setSyncError(`Client save failed: ${error.message}`);
        setState((prev) => ({
          ...prev,
          clients: prev.clients.filter((c) => c.id !== created.id),
        }));
        return null;
      }
      setSyncError(null);
    }
    return created;
  };

  const updateClient = (id: string, patch: Partial<Client>) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    if (isCloud && supabase) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.name !== undefined) dbPatch.name = patch.name;
      if (patch.phone !== undefined) dbPatch.phone = patch.phone;
      if (patch.email !== undefined) dbPatch.email = patch.email;
      if (patch.preferredStaffId !== undefined) dbPatch.preferred_staff_id = patch.preferredStaffId;
      if (patch.notes !== undefined) dbPatch.notes = patch.notes;
      if (patch.vip !== undefined) dbPatch.vip = patch.vip;
      void supabase.from('clients').update(dbPatch).eq('id', id);
    }
  };

  const addService = (input: Omit<ServiceItem, 'id'>): ServiceItem => {
    const created: ServiceItem = {
      ...input,
      id: makeId('sv'),
    };
    setState((prev) => ({
      ...prev,
      services: [...prev.services, created],
    }));
    if (isCloud && supabase) {
      void supabase.from('services').insert({
        id: created.id,
        name: created.name,
        category: created.category,
        duration_minutes: created.durationMinutes,
        price: created.price,
        active: created.active,
      });
    }
    return created;
  };

  const updateService = (id: string, patch: Partial<ServiceItem>) => {
    setState((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    if (isCloud && supabase) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.name !== undefined) dbPatch.name = patch.name;
      if (patch.category !== undefined) dbPatch.category = patch.category;
      if (patch.durationMinutes !== undefined) dbPatch.duration_minutes = patch.durationMinutes;
      if (patch.price !== undefined) dbPatch.price = patch.price;
      if (patch.active !== undefined) dbPatch.active = patch.active;
      void supabase.from('services').update(dbPatch).eq('id', id);
    }
  };

  const addStaff = (input: Omit<StaffMember, 'id'>): StaffMember => {
    const created: StaffMember = {
      ...input,
      id: makeId('st'),
    };
    setState((prev) => ({
      ...prev,
      staff: [...prev.staff, created],
    }));
    if (isCloud && supabase) {
      void supabase.from('staff').insert({
        id: created.id,
        name: created.name,
        role: created.role,
        specialty: created.specialty,
        color: created.color,
        shift_start: created.shiftStart,
        shift_end: created.shiftEnd,
        active: created.active,
      });
    }
    return created;
  };

  const updateStaff = (id: string, patch: Partial<StaffMember>) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => (st.id === id ? { ...st, ...patch } : st)),
    }));
    if (isCloud && supabase) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.name !== undefined) dbPatch.name = patch.name;
      if (patch.role !== undefined) dbPatch.role = patch.role;
      if (patch.specialty !== undefined) dbPatch.specialty = patch.specialty;
      if (patch.color !== undefined) dbPatch.color = patch.color;
      if (patch.shiftStart !== undefined) dbPatch.shift_start = patch.shiftStart;
      if (patch.shiftEnd !== undefined) dbPatch.shift_end = patch.shiftEnd;
      if (patch.active !== undefined) dbPatch.active = patch.active;
      void supabase.from('staff').update(dbPatch).eq('id', id);
    }
  };

  const deleteStaff = (id: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((st) => st.id !== id),
    }));
    if (isCloud && supabase) {
      void supabase.from('staff').delete().eq('id', id);
    }
  };

  const updateSettings = (patch: Partial<SalonSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    if (isCloud && supabase) {
      const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (patch.salonName !== undefined) dbPatch.salon_name = patch.salonName;
      if (patch.currencySymbol !== undefined) dbPatch.currency_symbol = patch.currencySymbol;
      if (patch.openTime !== undefined) dbPatch.open_time = patch.openTime;
      if (patch.closeTime !== undefined) dbPatch.close_time = patch.closeTime;
      if (patch.slotStepMinutes !== undefined) dbPatch.slot_step_minutes = patch.slotStepMinutes;
      if (patch.activeStaffDeskName !== undefined)
        dbPatch.active_staff_desk_name = patch.activeStaffDeskName;
      void supabase.from('salon_settings').update(dbPatch).eq('id', 'default');
    }
  };

  const resetDemoData = () => {
    const fresh = createSeedState();
    setState(fresh);
  };

  const importState = (next: SalonState) => {
    setState(next);
  };

  const setUserRole = (email: string, role: UserRole) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;
    setUserRoles((prev) => {
      const exists = prev.some((r) => r.email === cleanEmail);
      return exists
        ? prev.map((r) => (r.email === cleanEmail ? { ...r, role } : r))
        : [...prev, { email: cleanEmail, role }];
    });
    if (isCloud && supabase) {
      void supabase.from('user_roles').upsert({ email: cleanEmail, role });
    }
  };

  const removeUserRole = (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    setUserRoles((prev) => prev.filter((r) => r.email !== cleanEmail));
    if (isCloud && supabase) {
      void supabase.from('user_roles').delete().eq('email', cleanEmail);
    }
  };

  const addRequest = async (
    input: Omit<StaffRequest, 'id' | 'status' | 'createdAt'>
  ): Promise<boolean> => {
    const created: StaffRequest = {
      ...input,
      id: makeId('rq'),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      requests: [created, ...(prev.requests ?? [])],
    }));
    if (isCloud && supabase) {
      const { error } = await supabase.from('staff_requests').insert({
        id: created.id,
        staff_name: created.staffName,
        type: created.type,
        request_date: created.requestDate,
        amount: created.amount ?? null,
        reason: created.reason,
        status: created.status,
        created_at: created.createdAt,
      });
      if (error) {
        setSyncError(`Request failed: ${error.message}`);
        return false;
      }
    }
    return true;
  };

  const updateRequestStatus = async (id: string, status: RequestStatus) => {
    setState((prev) => ({
      ...prev,
      requests: (prev.requests ?? []).map((r) => (r.id === id ? { ...r, status } : r)),
    }));
    if (isCloud && supabase) {
      const { error } = await supabase.from('staff_requests').update({ status }).eq('id', id);
      if (error) setSyncError(`Request update failed: ${error.message}`);
    }
  };

  const deleteRequest = async (id: string) => {
    setState((prev) => ({
      ...prev,
      requests: (prev.requests ?? []).filter((r) => r.id !== id),
    }));
    if (isCloud && supabase) {
      const { error } = await supabase.from('staff_requests').delete().eq('id', id);
      if (error) setSyncError(`Request delete failed: ${error.message}`);
    }
  };

  const addStockItem = async (
    input: Omit<StockItem, 'id' | 'updatedAt'>
  ): Promise<boolean> => {
    const created: StockItem = {
      ...input,
      id: makeId('sk'),
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      stock: [...(prev.stock ?? []), created],
    }));
    if (isCloud && supabase) {
      const { error } = await supabase.from('stock_items').insert({
        id: created.id,
        name: created.name,
        category: created.category,
        quantity: created.quantity,
        unit: created.unit,
        min_level: created.minLevel,
        updated_at: created.updatedAt,
      });
      if (error) {
        setState((prev) => ({
          ...prev,
          stock: (prev.stock ?? []).filter((item) => item.id !== created.id),
        }));
        const rlsHint = /row-level security|policy/i.test(error.message)
          ? ' Run the Public insert stock_items policy in supabase/schema.sql.'
          : '';
        setSyncError(`Stock save failed: ${error.message}.${rlsHint}`);
        return false;
      }
      setSyncError(null);
    }
    return true;
  };

  const patchStockItem = async (
    id: string,
    localPatch: Partial<StockItem>,
    dbPatch: Record<string, unknown>,
    errorLabel: string
  ) => {
    const updatedAt = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      stock: (prev.stock ?? []).map((item) =>
        item.id === id ? { ...item, ...localPatch, updatedAt } : item
      ),
    }));
    if (isCloud && supabase) {
      const { data, error } = await supabase
        .from('stock_items')
        .update({ ...dbPatch, updated_at: updatedAt })
        .eq('id', id)
        .select('id');
      if (error || !data || data.length === 0) {
        setSyncError(
          error
            ? `${errorLabel}: ${error.message}`
            : `${errorLabel}: Update was blocked by Supabase RLS. Run the stock_items policies in supabase/schema.sql.`
        );
        void fetchCloudState({ silent: true });
      } else {
        setSyncError(null);
      }
    }
  };

  const updateStockQuantity = async (id: string, quantity: number) => {
    const safeQty = Math.max(0, Math.round(quantity));
    await patchStockItem(id, { quantity: safeQty }, { quantity: safeQty }, 'Stock update failed');
  };

  const updateStockMinLevel = async (id: string, minLevel: number) => {
    const safeMin = Math.max(0, Math.round(minLevel));
    await patchStockItem(id, { minLevel: safeMin }, { min_level: safeMin }, 'Alert level update failed');
  };

  const notifyLowStock = async (id: string) => {
    await patchStockItem(id, {}, {}, 'Stock alert failed');
  };

  const deleteStockItem = async (id: string) => {
    setState((prev) => ({
      ...prev,
      stock: (prev.stock ?? []).filter((item) => item.id !== id),
    }));
    if (isCloud && supabase) {
      const { error } = await supabase.from('stock_items').delete().eq('id', id);
      if (error) setSyncError(`Stock delete failed: ${error.message}`);
    }
  };

  const currentRole: UserRole = (() => {
    if (!isCloud) return localRole;
    if (!session) return 'staff';
    if (
      session.user.app_metadata?.role === 'admin' ||
      session.user.user_metadata?.role === 'admin'
    ) {
      return 'admin';
    }
    if (!rolesReady) return 'staff';
    const myEmail = session.user.email?.toLowerCase() ?? '';
    const found = userRoles.find((r) => r.email === myEmail);
    return found ? found.role : 'staff';
  })();

  return {
    state,
    isCloud,
    syncing,
    syncError,
    clearSyncError: () => setSyncError(null),
    currentRole,
    userRoles,
    rolesReady,
    setLocalRole,
    setUserRole,
    removeUserRole,
    refreshCloud: fetchCloudState,
    addAppointment,
    updateAppointment,
    setAppointmentStatus,
    deleteAppointment,
    addClient,
    updateClient,
    addService,
    updateService,
    addStaff,
    updateStaff,
    deleteStaff,
    addRequest,
    updateRequestStatus,
    deleteRequest,
    addStockItem,
    updateStockQuantity,
    updateStockMinLevel,
    notifyLowStock,
    deleteStockItem,
    updateSettings,
    resetDemoData,
    importState,
  };
}
