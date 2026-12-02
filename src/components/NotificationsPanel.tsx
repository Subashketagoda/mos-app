import React from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  Calendar,
  CalendarOff,
  CheckCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { DevicePermissionState } from '../utils/notifications';

export type AppNotificationKind = 'booking' | 'request' | 'stock';

export interface AppNotification {
  id: string;
  kind: AppNotificationKind;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  targetTab: 'schedule' | 'requests' | 'stock';
}

interface NotificationsPanelProps {
  isOpen: boolean;
  notifications: AppNotification[];
  alertsEnabled: boolean;
  permission: DevicePermissionState;
  onClose: () => void;
  onToggleAlerts: () => void;
  onEnableDeviceNotifications: () => void;
  onSendTestNotification: () => void;
  onSelectNotification: (item: AppNotification) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

function formatNotifTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({
  isOpen,
  notifications,
  alertsEnabled,
  permission,
  onClose,
  onToggleAlerts,
  onEnableDeviceNotifications,
  onSendTestNotification,
  onSelectNotification,
  onMarkAllRead,
  onClearAll,
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-start sm:justify-end sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-zinc-800 bg-[#111114] shadow-2xl sm:mt-14 sm:max-w-md sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-[#18181B] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white">Notifications</h2>
            {unreadCount > 0 && (
              <span className="tabular-nums rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                {unreadCount} new
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Device & Sound Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-[#141418] px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleAlerts}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold transition-colors ${
                alertsEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-700 bg-[#18181B] text-zinc-400 hover:text-white'
              }`}
            >
              {alertsEnabled ? (
                <Bell className="h-3.5 w-3.5" />
              ) : (
                <BellOff className="h-3.5 w-3.5" />
              )}
              <span>{alertsEnabled ? 'Alerts On' : 'Muted'}</span>
            </button>

            {permission === 'default' && (
              <button
                type="button"
                onClick={onEnableDeviceNotifications}
                className="rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-500"
              >
                Enable Push
              </button>
            )}
            {permission === 'granted' && (
              <button
                type="button"
                onClick={onSendTestNotification}
                className="rounded-lg border border-zinc-700 bg-[#18181B] px-2.5 py-1.5 font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white"
              >
                Test Alert
              </button>
            )}
            {permission === 'denied' && (
              <span className="text-[11px] text-amber-300">
                Blocked in browser settings
              </span>
            )}
          </div>

          {notifications.length > 0 && (
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  title="Mark all as read"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Read all</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-400 hover:bg-red-500/10 hover:text-red-300"
                title="Clear notifications"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>

        {/* Feed */}
        <div className="flex-1 overflow-y-auto divide-y divide-zinc-800/80">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#18181B] text-zinc-500">
                <Bell className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-zinc-200">No notifications yet</p>
              <p className="mt-1 text-xs text-zinc-400">
                Live updates for bookings, Day Off/Advance requests, and low stock will appear here.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const Icon =
                item.kind === 'stock'
                  ? AlertTriangle
                  : item.kind === 'request'
                    ? CalendarOff
                    : Calendar;
              const iconTone =
                item.kind === 'stock'
                  ? 'bg-amber-500/15 text-amber-400'
                  : item.kind === 'request'
                    ? 'bg-sky-500/15 text-sky-400'
                    : 'bg-emerald-500/15 text-emerald-400';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNotification(item)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#18181B] ${
                    !item.read ? 'bg-[#151519]' : ''
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconTone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-white">{item.title}</p>
                      <span className="tabular-nums shrink-0 text-[10px] text-zinc-500">
                        {formatNotifTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-400">{item.body}</p>
                  </div>
                  {!item.read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
