import type { Session } from '@supabase/supabase-js';
import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Clock,
  LogOut,
  Package,
  Plus,
  Settings,
  Sparkles,
  UserPlus,
  Wifi,
} from 'lucide-react';
import { AppointmentDetailDrawer } from './components/AppointmentDetailDrawer';
import { BookingDrawer } from './components/BookingDrawer';
import { StaffAndSettingsView } from './components/CatalogAndStaffView';
import { RequestsView } from './components/RequestsView';
import { ScheduleTimeline } from './components/ScheduleTimeline';
import { StaffAuthGate } from './components/StaffAuthGate';
import { StockView } from './components/StockView';
import { createStaffAuthAccount, getSupabaseClient } from './lib/supabase';
import { useSalonStore } from './store/useSalonStore';
import type { Appointment, AppointmentStatus } from './types/salon';
import { STATUS_META } from './utils/status';
import {
  addDaysISO,
  formatReadableDate,
  getTodayISO,
  minutesToTime,
} from './utils/time';

type NavTab = 'schedule' | 'requests' | 'stock' | 'staff';

const STAFF_VIEWER_KEY = 'mosphere_staff_viewer_name';

export function App() {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState<Session | null>(null);
  const [staffViewerName, setStaffViewerName] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STAFF_VIEWER_KEY);
    } catch {
      return null;
    }
  });
  const [authChecked, setAuthChecked] = useState<boolean>(() => !supabase);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setAuthChecked(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => subscription.unsubscribe();
  }, [supabase]);

  const {
    state,
    isCloud,
    syncing,
    syncError,
    clearSyncError,
    currentRole,
    userRoles,
    rolesReady,
    setLocalRole,
    setUserRole,
    removeUserRole,
    addAppointment,
    updateAppointment,
    setAppointmentStatus,
    deleteAppointment,
    addClient,
    addStaff,
    updateStaff,
    deleteStaff,
    addRequest,
    updateRequestStatus,
    deleteRequest,
    addStockItem,
    updateStockQuantity,
    deleteStockItem,
    updateSettings,
    resetDemoData,
    importState,
  } = useSalonStore(session, staffViewerName);

  const isAdmin = currentRole === 'admin';

  const [activeTab, setActiveTab] = useState<NavTab>('schedule');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO);

  // Drawers
  const [bookingDrawerOpen, setBookingDrawerOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [drawerInitialStaffId, setDrawerInitialStaffId] = useState<string>('');
  const [drawerInitialTime, setDrawerInitialTime] = useState<string>('10:00');
  const [drawerIsWalkIn, setDrawerIsWalkIn] = useState<boolean>(false);
  const [detailAppointmentId, setDetailAppointmentId] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const todayISO = getTodayISO();

  const detailAppointment = useMemo(
    () => state.appointments.find((a) => a.id === detailAppointmentId) ?? null,
    [state.appointments, detailAppointmentId]
  );

  const dayMetrics = useMemo(() => {
    const dayAppts = state.appointments.filter(
      (a) => a.date === selectedDate && a.status !== 'cancelled' && a.status !== 'no_show'
    );
    const activeFloor = dayAppts.filter(
      (a) => a.status === 'checked_in' || a.status === 'in_chair'
    ).length;
    const completedRevenue = dayAppts
      .filter((a) => a.status === 'completed')
      .reduce((sum, a) => sum + a.price, 0);
    const expectedRevenue = dayAppts.reduce((sum, a) => sum + a.price, 0);

    return {
      totalBookings: dayAppts.length,
      activeFloor,
      completedRevenue,
      expectedRevenue,
    };
  }, [state.appointments, selectedDate]);

  const openNewBooking = (opts?: {
    staffId?: string;
    startTime?: string;
    walkIn?: boolean;
  }) => {
    const now = new Date();
    const roundedMins = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 15) * 15;
    const defaultTime =
      selectedDate === todayISO
        ? minutesToTime(
            Math.max(
              9 * 60,
              Math.min(19 * 60, roundedMins)
            )
          )
        : '10:00';

    setEditingAppointment(null);
    setDrawerInitialStaffId(
      opts?.staffId ?? state.staff.find((s) => s.active)?.id ?? ''
    );
    setDrawerInitialTime(opts?.startTime ?? defaultTime);
    setDrawerIsWalkIn(Boolean(opts?.walkIn));
    setBookingDrawerOpen(true);
  };

  const handleSaveBooking = async (
    payload: Omit<Appointment, 'id' | 'createdAt' | 'updatedAt'>,
    editingId?: string
  ): Promise<boolean> => {
    if (editingId) {
      await updateAppointment(editingId, payload);
      setSelectedDate(payload.date);
      showToast('Booking updated');
      return true;
    }
    const saved = await addAppointment(payload);
    if (saved) {
      setSelectedDate(payload.date);
      showToast(payload.source === 'walk_in' ? 'Walk-in checked in' : 'Booking confirmed');
      return true;
    }
    return false;
  };

  const handleStatusChange = (id: string, status: AppointmentStatus) => {
    setAppointmentStatus(id, status);
    showToast(`Marked as ${STATUS_META[status].label}`);
  };

  const navItems: { id: NavTab; label: string; icon: typeof Calendar; adminOnly?: boolean }[] = [
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'requests', label: 'Day Off / Advance', icon: CalendarOff },
    { id: 'stock', label: 'Stock', icon: Package },
    { id: 'staff', label: 'Staff & Settings', icon: Settings, adminOnly: true },
  ];

  const visibleNavItems = isAdmin ? navItems : navItems.filter((item) => !item.adminOnly);

  useEffect(() => {
    if (!isAdmin && activeTab === 'staff') {
      setActiveTab('schedule');
    }
  }, [isAdmin, activeTab]);

  const handleStaffEnter = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    try {
      localStorage.setItem(STAFF_VIEWER_KEY, clean);
    } catch {
      // Ignore storage errors
    }
    if (!isCloud) {
      const exists = state.staff.some(
        (s) => s.name.trim().toLowerCase() === clean.toLowerCase()
      );
      if (!exists) {
        addStaff({
          name: clean,
          role: 'Staff',
          specialty: '',
          color: '#1F4E46',
          shiftStart: '09:00',
          shiftEnd: '18:30',
          active: true,
        });
      }
    }
    setStaffViewerName(clean);
  };

  const handleSignOut = () => {
    try {
      localStorage.removeItem(STAFF_VIEWER_KEY);
    } catch {
      // Ignore storage errors
    }
    setStaffViewerName(null);
    if (supabase && session) {
      void supabase.auth.signOut();
    }
  };

  if (supabase && !authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090B] text-sm text-zinc-400">
        Connecting to Mosphere Staff Desk...
      </div>
    );
  }

  if (supabase && !session && !staffViewerName) {
    return <StaffAuthGate onSuccess={() => {}} onStaffEnter={handleStaffEnter} />;
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      {/* Top Staff Desk Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-[#111114]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand + Staff Desk Badge */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-800 bg-black p-0.5 shadow-xs">
              <img
                src={`${import.meta.env.BASE_URL}mosphere-logo.png`}
                alt="Mosphere logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white">
                  {state.settings.salonName}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                    isCloud
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  <Wifi className="h-2.5 w-2.5" />
                  {isCloud ? (syncing ? 'Syncing...' : 'Live') : 'Local'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Grab Life · Staff Desk
              </p>
            </div>
          </div>

          {/* Center Date Controls */}
          {activeTab === 'schedule' && (
            <div className="order-3 flex w-full items-center justify-between gap-1.5 rounded-xl border border-zinc-800 bg-[#18181B] p-1 sm:order-2 sm:w-auto">
              <button
                type="button"
                onClick={() => setSelectedDate((d) => addDaysISO(d, -1))}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                title="Previous day"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayISO)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  selectedDate === todayISO
                    ? 'bg-emerald-600 text-white'
                    : 'text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                Today
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="tabular-nums rounded-lg bg-transparent px-2 py-1 text-xs font-semibold text-zinc-100 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSelectedDate((d) => addDaysISO(d, 1))}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                title="Next day"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Primary Staff Actions */}
          <div className="order-2 flex items-center gap-2 sm:order-3">
            {!isCloud && (
              <button
                type="button"
                onClick={() => setLocalRole(isAdmin ? 'staff' : 'admin')}
                className="rounded-lg border border-zinc-700 bg-[#18181B] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:bg-zinc-800"
                title="Switch local preview role"
              >
                {isAdmin ? 'Admin' : 'Staff'}
              </button>
            )}
            <span
              className={`inline-flex rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                isAdmin
                  ? 'bg-zinc-800 text-zinc-200'
                  : 'border border-amber-500/30 bg-amber-500/15 text-amber-300'
              }`}
            >
              {isAdmin
                ? 'Admin'
                : `${staffViewerName ? staffViewerName : 'Staff'} · View`}
            </span>
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => openNewBooking({ walkIn: true })}
                  className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Walk-In
                </button>
                <button
                  type="button"
                  onClick={() => openNewBooking({ walkIn: false })}
                  className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Booking
                </button>
              </>
            )}
            {isCloud && (
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out / Switch user"
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-[#18181B] px-2.5 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation + Day Pulse Strip */}
        <div className="border-t border-zinc-800 bg-[#09090B]/60">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
            <nav className="flex items-center gap-1 overflow-x-auto">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'border-emerald-500 text-emerald-400'
                        : 'border-transparent text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Compact Live Metrics */}
            <div className="hidden items-center gap-4 text-xs text-zinc-400 lg:flex">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-zinc-500" />
                <span>{formatReadableDate(selectedDate)}</span>
              </span>
              <span className="tabular-nums font-medium">
                <strong className="text-white">{dayMetrics.totalBookings}</strong> bookings
              </span>
              <span className="tabular-nums font-medium">
                <strong className="text-emerald-400">{dayMetrics.activeFloor}</strong> on floor
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-4xl px-4 py-4 pb-24 sm:px-6 md:py-5 md:pb-10">
        {syncError && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-300">
            <span>
              <strong>Sync Error:</strong> {syncError}
            </span>
            <button
              type="button"
              onClick={clearSyncError}
              className="rounded px-2 py-0.5 text-red-300 hover:bg-red-500/20"
            >
              Dismiss
            </button>
          </div>
        )}
        {isCloud && !rolesReady && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <strong>Action needed in Supabase:</strong> Run the updated{' '}
            <code className="rounded bg-amber-500/20 px-1 py-0.5 font-mono">supabase/schema.sql</code>{' '}
            in Supabase SQL Editor to create the <code className="font-mono">user_roles</code>{' '}
            table.
          </div>
        )}
        {activeTab === 'schedule' && (
          <div className="space-y-3">
            {/* Mobile Day Summary Strip */}
            <div className="mx-auto flex max-w-2xl items-center justify-between rounded-xl border border-zinc-800 bg-[#111114] px-4 py-2.5 text-xs lg:hidden">
              <span className="font-medium text-zinc-400">
                <strong className="tabular-nums text-white">{dayMetrics.totalBookings}</strong>{' '}
                bookings
              </span>
              <span className="text-[11px] font-medium text-zinc-400">
                {formatReadableDate(selectedDate)}
              </span>
            </div>

            <ScheduleTimeline
              date={selectedDate}
              openTime={state.settings.openTime}
              closeTime={state.settings.closeTime}
              slotStepMinutes={state.settings.slotStepMinutes}
              currencySymbol={state.settings.currencySymbol}
              staff={state.staff}
              clients={state.clients}
              services={state.services}
              appointments={state.appointments}
              showCancelled={false}
              selectedStaffFilter="all"
              readOnly={!isAdmin}
              onSelectSlot={(staffId, startTime) =>
                isAdmin && openNewBooking({ staffId, startTime, walkIn: false })
              }
              onSelectAppointment={(appt) => setDetailAppointmentId(appt.id)}
              onStatusChange={handleStatusChange}
            />
          </div>
        )}

        {activeTab === 'requests' && (
          <RequestsView
            requests={state.requests ?? []}
            isAdmin={isAdmin}
            staffViewerName={staffViewerName}
            currencySymbol={state.settings.currencySymbol}
            onAddRequest={async (input) => {
              const ok = await addRequest(input);
              if (ok) showToast('Request submitted');
              return ok;
            }}
            onUpdateStatus={(id, status) => {
              void updateRequestStatus(id, status);
              showToast(`Request ${status}`);
            }}
            onDeleteRequest={(id) => {
              void deleteRequest(id);
              showToast('Request deleted');
            }}
          />
        )}

        {activeTab === 'stock' && (
          <StockView
            stock={state.stock ?? []}
            isAdmin={isAdmin}
            onAddStock={async (input) => {
              const ok = await addStockItem(input);
              if (ok) showToast('Stock item added');
              return ok;
            }}
            onUpdateQuantity={(id, qty) => {
              void updateStockQuantity(id, qty);
            }}
            onDeleteStock={(id) => {
              void deleteStockItem(id);
              showToast('Stock item removed');
            }}
          />
        )}

        {isAdmin && activeTab === 'staff' && (
          <StaffAndSettingsView
            state={state}
            isCloud={isCloud}
            userRoles={userRoles}
            onSetUserRole={(email, role) => {
              setUserRole(email, role);
              showToast(`Saved ${role} role for ${email}`);
            }}
            onRemoveUserRole={(email) => {
              removeUserRole(email);
              showToast(`Removed role for ${email}`);
            }}
            onCreateStaffLogin={async (email, password) => {
              const res = await createStaffAuthAccount(email, password);
              if (res.ok) {
                setUserRole(email, 'staff');
                showToast(
                  res.needsEmailConfirm
                    ? 'Staff login created (check email to confirm)'
                    : 'Staff login created (View-Only)'
                );
              }
              return res;
            }}
            onAddStaff={(input) => {
              addStaff(input);
              showToast('Staff member added');
            }}
            onUpdateStaff={(id, patch) => {
              updateStaff(id, patch);
              showToast('Staff updated');
            }}
            onDeleteStaff={(id) => {
              deleteStaff(id);
              showToast('Staff member removed');
            }}
            onUpdateSettings={updateSettings}
            onResetDemo={() => {
              resetDemoData();
              showToast('Demo data restored');
            }}
            onImportState={(next) => {
              importState(next);
              showToast('Backup imported');
            }}
          />
        )}
      </main>

      {/* Drawers */}
      <BookingDrawer
        isOpen={bookingDrawerOpen}
        editingAppointment={editingAppointment}
        initialDate={selectedDate}
        initialStaffId={drawerInitialStaffId}
        initialStartTime={drawerInitialTime}
        isWalkIn={drawerIsWalkIn}
        openTime={state.settings.openTime}
        closeTime={state.settings.closeTime}
        currencySymbol={state.settings.currencySymbol}
        staff={state.staff}
        clients={state.clients}
        services={state.services}
        appointments={state.appointments}
        onClose={() => setBookingDrawerOpen(false)}
        onSave={handleSaveBooking}
        onQuickCreateClient={(input) =>
          addClient({
            name: input.name,
            phone: input.phone,
            notes: input.notes,
            vip: false,
          })
        }
      />

      <AppointmentDetailDrawer
        appointment={detailAppointment}
        client={state.clients.find((c) => c.id === detailAppointment?.clientId)}
        stylist={state.staff.find((s) => s.id === detailAppointment?.staffId)}
        services={state.services}
        currencySymbol={state.settings.currencySymbol}
        readOnly={!isAdmin}
        onClose={() => setDetailAppointmentId(null)}
        onStatusChange={handleStatusChange}
        onEdit={(appt) => {
          setDetailAppointmentId(null);
          setEditingAppointment(appt);
          setBookingDrawerOpen(true);
        }}
        onDelete={(id) => {
          deleteAppointment(id);
          showToast('Booking deleted');
        }}
      />

      {/* Sticky Mobile Admin Action Bar */}
      {isAdmin && activeTab === 'schedule' && (
        <div className="fixed right-0 bottom-0 left-0 z-30 flex items-center gap-2.5 border-t border-zinc-800 bg-[#111114]/95 px-4 py-3 backdrop-blur-xs md:hidden">
          <button
            type="button"
            onClick={() => openNewBooking({ walkIn: true })}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 py-2.5 text-xs font-semibold text-emerald-300"
          >
            <UserPlus className="h-4 w-4" />
            Walk-In
          </button>
          <button
            type="button"
            onClick={() => openNewBooking({ walkIn: false })}
            className="flex flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-xs"
          >
            <Plus className="h-4 w-4" />
            New Booking
          </button>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed right-4 bottom-20 z-50 flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg md:bottom-5">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
