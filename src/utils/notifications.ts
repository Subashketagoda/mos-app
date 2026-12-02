export type DevicePermissionState = NotificationPermission | 'unsupported';

const BASE = import.meta.env.BASE_URL || '/';
const ICON_URL = `${BASE}icon-192.png`;

/**
 * Registers the lightweight service worker so mobile browsers (e.g. Android Chrome)
 * can deliver native notifications via ServiceWorkerRegistration.showNotification().
 */
export async function registerNotificationWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register(`${BASE}sw.js`, { scope: BASE });
  } catch {
    return null;
  }
}

export function getNotificationPermission(): DevicePermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<DevicePermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    await registerNotificationWorker();
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/**
 * Displays a native browser/device notification when permission is granted.
 * Prefers ServiceWorkerRegistration.showNotification() for mobile compatibility.
 */
export async function sendDeviceNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg =
        (await navigator.serviceWorker.getRegistration(BASE)) ??
        (await registerNotificationWorker());
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: ICON_URL,
          badge: ICON_URL,
          tag,
          data: { url: BASE },
        });
        return true;
      }
    }
  } catch {
    // Fall back to window.Notification on desktop browsers without SW
  }

  try {
    new Notification(title, { body, icon: ICON_URL, tag });
    return true;
  } catch {
    return false;
  }
}

/**
 * Plays a short notification chime using the Web Audio API.
 */
export function playNotificationChime(urgent = false): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (urgent) {
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(660, ctx.currentTime + 0.12);
    } else {
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
    }
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.32);
  } catch {
    // Ignore browser autoplay restrictions
  }
}
