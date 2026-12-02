import type { Session } from '@supabase/supabase-js';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Clock,
  LogOut,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  UserPlus,
  Wifi,
} from 'lucide-react';
import { AppointmentDetailDrawer } from './components/AppointmentDetailDrawer';
import { BookingDrawer } from './components/BookingDrawer';
import { StaffAndSettingsView } from './components/CatalogAndStaffView';
import {
  NotificationsPanel,
  type AppNotification,
} from './components/NotificationsPanel';
import { RequestsView } from './components/RequestsView';
import { ScheduleTimeline } from './components/ScheduleTimeline';
import { StaffAuthGate } from './components/StaffAuthGate';
import { StockView } from './components/StockView';
import { createStaffAuthAccount, getSupabaseClient } from './lib/supabase';
import { useSalonStore } from './store/useSalonStore';
import type {
  Appointment,
  AppointmentStatus,
  StaffRequest,
  StockItem,
} from './types/salon';
import { parseBookingNotes, SALON_BRANCHES, type SalonBranch } from './utils/booking';
import {
  getNotificationPermission,
  playNotificationChime,
  registerNotificationWorker,
  requestNotificationPermission,
  sendDeviceNotification,
  type DevicePermissionState,
} from './utils/notifications';
import { STATUS_META } from './utils/status';
import {
  addDaysISO,
  formatReadableDate,
  formatTime12h,
  getTodayISO,
  minutesToTime,
} from './utils/time';

type NavTab = 'schedule' | 'requests' | 'stock' | 'staff';

const STAFF_VIEWER_KEY = 'mosphere_staff_viewer_name';
const ALERTS_ENABLED_KEY = 'mosphere_low_stock_alerts';
const NOTIF_PROMPT_DISMISSED_KEY = 'mosphere_notif_prompt_dismissed';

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
    refreshCloud,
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
    updateStockMinLevel,
    notifyLowStock,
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
  const [stockAlertToast, setStockAlertToast] = useState<string | null>(null);
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(ALERTS_ENABLED_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [notifPermission, setNotifPermission] = useState<DevicePermissionState>(() =>
    getNotificationPermission()
  );
  const [notifPromptDismissed, setNotifPromptDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(NOTIF_PROMPT_DISMISSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [dismissedLowStockSig, setDismissedLowStockSig] = useState<string | null>(null);

  const prevSnapshotRef = useRef<{
    appointments: Map<string, Appointment>;
    requests: Map<string, StaffRequest>;
    stock: Map<string, StockItem>;
  } | null>(null);
  const sawCloudSyncRef = useRef(false);

  useEffect(() => {
    void registerNotificationWorker();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const showStockAlertToast = (msg: string) => {
    setStockAlertToast(msg);
    setTimeout(() => {
      setStockAlertToast((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const lowStockItems = useMemo(
    () => (state.stock ?? []).filter((item) => item.quantity <= item.minLevel),
    [state.stock]
  );

  const pendingRequestsCount = useMemo(
    () => (state.requests ?? []).filter((r) => r.status === 'pending').length,
    [state.requests]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const lowStockSignature = useMemo(
    () =>
      lowStockItems
        .map((item) => `${item.id}:${item.quantity}:${item.minLevel}:${item.updatedAt}`)
        .join('|'),
    [lowStockItems]
  );

  useEffect(() => {
    prevSnapshotRef.current = null;
    sawCloudSyncRef.current = false;
  }, [isCloud]);

  useEffect(() => {
    if (isCloud) {
      if (syncing) {
        sawCloudSyncRef.current = true;
        return;
      }
      if (!sawCloudSyncRef.current && prevSnapshotRef.current === null) {
        return;
      }
    }

    const currentAppointments = state.appointments ?? [];
    const currentRequests = state.requests ?? [];
    const currentStock = state.stock ?? [];

    const nextSnapshot = {
      appointments: new Map(currentAppointments.map((a) => [a.id, a])),
      requests: new Map(currentRequests.map((r) => [r.id, r])),
      stock: new Map(currentStock.map((s) => [s.id, s])),
    };

    const prev = prevSnapshotRef.current;
    if (prev === null) {
      prevSnapshotRef.current = nextSnapshot;
      return;
    }

    const clientMap = new Map(state.clients.map((c) => [c.id, c.name]));
    const newEntries: AppNotification[] = [];
    const nowIso = new Date().toISOString();

    // 1. Booking notifications (new, updated, or status changed)
    currentAppointments.forEach((appt) => {
      const old = prev.appointments.get(appt.id);
      const clientName = clientMap.get(appt.clientId) ?? 'Client';
      const parsed = parseBookingNotes(appt.notes);
      const branchLabel = parsed.branch ? ` · ${parsed.branch}` : '';
      const timeLabel = formatTime12h(appt.startTime);

      if (!old) {
        newEntries.push({
          id: `nf-ap-new-${appt.id}-${nowIso}`,
          kind: 'booking',
          title: `New Booking${branchLabel}`,
          body: `${clientName} at ${timeLabel} (${appt.date})${parsed.service ? ` · ${parsed.service}` : ''}`,
          createdAt: nowIso,
          read: false,
          targetTab: 'schedule',
        });
      } else if (old.status !== appt.status) {
        newEntries.push({
          id: `nf-ap-st-${appt.id}-${appt.updatedAt}`,
          kind: 'booking',
          title: `Booking ${STATUS_META[appt.status].label}`,
          body: `${clientName}${branchLabel} · ${timeLabel}`,
          createdAt: nowIso,
          read: false,
          targetTab: 'schedule',
        });
      } else if (
        old.date !== appt.date ||
        old.startTime !== appt.startTime ||
        old.notes !== appt.notes
      ) {
        newEntries.push({
          id: `nf-ap-ed-${appt.id}-${appt.updatedAt}`,
          kind: 'booking',
          title: `Booking Updated${branchLabel}`,
          body: `${clientName} at ${timeLabel} (${appt.date})${parsed.service ? ` · ${parsed.service}` : ''}`,
          createdAt: nowIso,
          read: false,
          targetTab: 'schedule',
        });
      }
    });

    // 2. Day Off / Advance Request notifications
    currentRequests.forEach((req) => {
      const old = prev.requests.get(req.id);
      const kindLabel = req.type === 'advance' ? 'Salary Advance' : 'Day Off';
      if (!old) {
        newEntries.push({
          id: `nf-rq-new-${req.id}-${nowIso}`,
          kind: 'request',
          title: `New ${kindLabel} Request`,
          body: `${req.staffName} · ${req.requestDate}${req.amount ? ` (${state.settings.currencySymbol}${req.amount.toLocaleString()})` : ''}`,
          createdAt: nowIso,
          read: false,
          targetTab: 'requests',
        });
      } else if (old.status !== req.status) {
        const statusText = req.status === 'approved' ? 'Approved' : 'Rejected';
        newEntries.push({
          id: `nf-rq-st-${req.id}-${req.status}-${nowIso}`,
          kind: 'request',
          title: `Request ${statusText}`,
          body: `${req.staffName} · ${kindLabel} (${req.requestDate})`,
          createdAt: nowIso,
          read: false,
          targetTab: 'requests',
        });
      }
    });

    // 3. Low Stock notifications
    const alertedStock = currentStock.filter((item) => {
      if (item.quantity > item.minLevel) return false;
      const old = prev.stock.get(item.id);
      if (!old) return true;
      return (
        item.quantity < old.quantity ||
        old.minLevel !== item.minLevel ||
        item.updatedAt !== old.updatedAt
      );
    });

    alertedStock.forEach((item) => {
      const qtyText =
        item.quantity === 0 ? 'Out of stock' : `${item.quantity} ${item.unit} left`;
      newEntries.push({
        id: `nf-sk-${item.id}-${item.updatedAt}`,
        kind: 'stock',
        title: `Low Stock: ${item.name}`,
        body: `${qtyText} (Alert ≤ ${item.minLevel} ${item.unit})`,
        createdAt: nowIso,
        read: false,
        targetTab: 'stock',
      });
    });

    prevSnapshotRef.current = nextSnapshot;

    if (newEntries.length === 0) return;

    setNotifications((prevList) => [...newEntries, ...prevList].slice(0, 30));

    if (alertsEnabled) {
      const hasStock = alertedStock.length > 0;
      const headline = newEntries[0];
      if (hasStock) {
        const first = alertedStock[0];
        const qtyText =
          first.quantity === 0 ? 'Out of stock' : `${first.quantity} ${first.unit} left`;
        showStockAlertToast(
          alertedStock.length === 1
            ? `Low Stock: ${first.name} (${qtyText})`
            : `Low Stock (${alertedStock.length} items): ${first.name} (${qtyText})`
        );
      } else {
        showToast(`${headline.title}: ${headline.body}`);
      }
      playNotificationChime(hasStock);
      void sendDeviceNotification(headline.title, headline.body, headline.kind);
    }
  }, [
    state.appointments,
    state.requests,
    state.stock,
    state.clients,
    state.settings.currencySymbol,
    isCloud,
    syncing,
    alertsEnabled,
  ]);

  const handleEnableDeviceNotifications = async () => {
    const result = await requestNotificationPermission();
    setNotifPermission(result);
    if (result === 'granted') {
      setAlertsEnabled(true);
      try {
        localStorage.setItem(ALERTS_ENABLED_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
      playNotificationChime(false);
      await sendDeviceNotification(
        'Mosphere Notifications Enabled',
        'You will now receive live alerts for bookings, requests & low stock.',
        'welcome'
      );
      showToast('Device notifications enabled!');
    } else if (result === 'denied') {
      showToast('Notifications blocked in browser settings');
    } else if (result === 'unsupported') {
      showToast('In-app alerts are active (push not supported in this browser)');
    }
  };

  const handleToggleAlerts = () => {
    const next = !alertsEnabled;
    setAlertsEnabled(next);
    try {
      localStorage.setItem(ALERTS_ENABLED_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    if (next && getNotificationPermission() === 'default') {
      void handleEnableDeviceNotifications();
      return;
    }
    showToast(
      next
        ? 'Notifications enabled on this device'
        : 'Pop-up notifications muted on this device'
    );
  };

  const todayISO = getTodayISO();
  const [branchFilter, setBranchFilter] = useState<'all' | SalonBranch>('all');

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
    const nawalaCount = dayAppts.filter(
      (a) => parseBookingNotes(a.notes).branch === 'Nawala'
    ).length;
    const negomboCount = dayAppts.filter(
      (a) => parseBookingNotes(a.notes).branch === 'Negombo'
    ).length;

    return {
      totalBookings: dayAppts.length,
      activeFloor,
      completedRevenue,
      expectedRevenue,
      nawalaCount,
      negomboCount,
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
                {isCloud ? (
                  <button
                    type="button"
                    onClick={() => void refreshCloud()}
                    title="Tap to sync latest updates"
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                  >
                    <Wifi className="h-2.5 w-2.5" />
                    <span>{syncing ? 'Syncing...' : 'Live'}</span>
                    <RefreshCw className={`h-2.5 w-2.5 ${syncing ? 'animate-spin' : ''}`} />
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-400">
                    <Wifi className="h-2.5 w-2.5" />
                    Local
                  </span>
                )}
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
            <button
              type="button"
              onClick={() => {
                setNotifPermission(getNotificationPermission());
                setNotificationsOpen(true);
              }}
              title="Notifications"
              className="relative inline-flex items-center justify-center rounded-lg border border-zinc-700 bg-[#18181B] p-2 text-zinc-300 hover:bg-zinc-800 hover:text-white"
            >
              <Bell className="h-4 w-4" />
              {(unreadNotificationsCount > 0 || notifPermission === 'default') && (
                <span
                  className={`absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${
                    unreadNotificationsCount > 0 ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                >
                  {unreadNotificationsCount > 0 ? unreadNotificationsCount : '!'}
                </span>
              )}
            </button>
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
                    {item.id === 'requests' && isAdmin && pendingRequestsCount > 0 && (
                      <span className="tabular-nums rounded-full bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                        {pendingRequestsCount}
                      </span>
                    )}
                    {item.id === 'stock' && lowStockItems.length > 0 && (
                      <span className="tabular-nums rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        {lowStockItems.length}
                      </span>
                    )}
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
        {notifPermission === 'default' && !notifPromptDismissed && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
            <div className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                Turn on notifications to receive live alerts for bookings, staff requests &amp; low
                stock on this device.
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => void handleEnableDeviceNotifications()}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
              >
                Enable Notifications
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotifPromptDismissed(true);
                  try {
                    localStorage.setItem(NOTIF_PROMPT_DISMISSED_KEY, 'true');
                  } catch {
                    // Ignore storage errors
                  }
                }}
                className="rounded-lg px-2 py-1.5 text-emerald-300/80 hover:bg-emerald-500/20 hover:text-emerald-200"
              >
                Later
              </button>
            </div>
          </div>
        )}
        {lowStockItems.length > 0 && dismissedLowStockSig !== lowStockSignature && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <div className="flex min-w-0 items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <p className="font-semibold text-amber-200">
                  Low Stock Alert ({lowStockItems.length}{' '}
                  {lowStockItems.length === 1 ? 'item' : 'items'})
                </p>
                <p className="mt-0.5 text-amber-200/85">
                  {lowStockItems
                    .slice(0, 3)
                    .map((item) =>
                      item.quantity === 0
                        ? `${item.name} (Out of stock)`
                        : `${item.name} (${item.quantity} ${item.unit})`
                    )
                    .join(' · ')}
                  {lowStockItems.length > 3 ? ` · +${lowStockItems.length - 3} more` : ''}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {activeTab !== 'stock' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('stock')}
                  className="rounded-lg bg-amber-500/20 px-3 py-1.5 font-semibold text-amber-200 hover:bg-amber-500/30"
                >
                  View Stock
                </button>
              )}
              <button
                type="button"
                onClick={() => setDismissedLowStockSig(lowStockSignature)}
                className="rounded-lg px-2 py-1.5 text-amber-300/80 hover:bg-amber-500/20 hover:text-amber-200"
              >
                Dismiss
              </button>
            </div>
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

            {/* Salon Location Filter (All / Nawala / Negombo) */}
            <div className="mx-auto flex max-w-2xl items-center gap-1.5 overflow-x-auto rounded-xl border border-zinc-800 bg-[#111114] p-1">
              <button
                type="button"
                onClick={() => setBranchFilter('all')}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  branchFilter === 'all'
                    ? 'bg-emerald-600 text-white'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                }`}
              >
                All ({dayMetrics.totalBookings})
              </button>
              {SALON_BRANCHES.map((loc) => {
                const count = loc === 'Nawala' ? dayMetrics.nawalaCount : dayMetrics.negomboCount;
                const active = branchFilter === loc;
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setBranchFilter(loc)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>
                      {loc} ({count})
                    </span>
                  </button>
                );
              })}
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
              selectedBranch={branchFilter}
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
            alertsEnabled={alertsEnabled}
            onToggleAlerts={handleToggleAlerts}
            onAddStock={async (input) => {
              const ok = await addStockItem(input);
              if (ok) {
                showToast(isAdmin ? 'Stock item added' : 'Low stock item sent to Admin');
              }
              return ok;
            }}
            onUpdateQuantity={(id, qty) => {
              void updateStockQuantity(id, qty);
            }}
            onUpdateMinLevel={(id, min) => {
              void updateStockMinLevel(id, min);
              showToast('Low stock alert limit updated');
            }}
            onNotifyLowStock={(id) => {
              void notifyLowStock(id);
              if (!alertsEnabled) {
                showToast('Low stock alert sent to Staff & Admin');
              }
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
        initialBranch={branchFilter === 'all' ? '' : branchFilter}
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

      {/* Notifications Panel */}
      <NotificationsPanel
        isOpen={notificationsOpen}
        notifications={notifications}
        alertsEnabled={alertsEnabled}
        permission={notifPermission}
        onClose={() => setNotificationsOpen(false)}
        onToggleAlerts={handleToggleAlerts}
        onEnableDeviceNotifications={() => void handleEnableDeviceNotifications()}
        onSendTestNotification={() => {
          playNotificationChime(false);
          void sendDeviceNotification(
            'Mosphere Test Alert',
            'Notifications are working on this device.',
            'test-alert'
          );
          showToast('Test notification sent');
        }}
        onSelectNotification={(item) => {
          setNotifications((prev) =>
            prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
          );
          setActiveTab(item.targetTab);
          setNotificationsOpen(false);
        }}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onClearAll={() => setNotifications([])}
      />

      {/* Low Stock Alert Toast */}
      {stockAlertToast && (
        <div className="fixed right-4 bottom-32 z-50 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-950/95 px-4 py-2.5 text-xs font-semibold text-amber-200 shadow-lg md:bottom-16">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{stockAlertToast}</span>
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
