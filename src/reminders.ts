/* Reminders that reach the phone.
   Everything here is local: the app computes today's reminder times from the
   user's own medications and routines, and asks the service worker to show a
   system notification. No server, no push keys, no account.

   Honest limits: a web app cannot wake itself when it has been fully closed.
   Notifications fire while the app is open (foreground or background tab).
   Anything missed while it was closed is shown as a catch-up card on next open. */

export type ReminderKind = 'med' | 'routine' | 'winddown' | 'test';

export type DueReminder = {
  key: string;
  at: number;
  time: string;
  title: string;
  body: string;
  kind: ReminderKind;
};

type MedLike = { id: string; title: string; dosage?: string; active: boolean; reminderTime: string | null };
type RoutineLike = { id: string; title: string; active: boolean; reminder?: { enabled: boolean; time: string } };

const FIRED_KEY = 'wl_fired_reminders_v1';
const CATCHUP_WINDOW_MIN = 12 * 60; // a reminder this old is shown as "missed", not fired late
const FIRE_WINDOW_MIN = 90;         // fire up to 90 minutes late while the app is open

export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window;
export const serviceWorkerSupported = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

export function localDayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseTimeToday(hhmm: string, now: Date = new Date()): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min, 0, 0);
  return d.getTime();
}

/** Today's reminders, built from the user's own data. Wind-down is always offered at 21:30. */
export function buildTodayReminders(meds: MedLike[], routines: RoutineLike[], now: Date = new Date()): DueReminder[] {
  const out: DueReminder[] = [];
  const day = localDayKey(now);

  for (const med of meds || []) {
    if (!med.active || !med.reminderTime) continue;
    const at = parseTimeToday(med.reminderTime, now);
    if (at === null) continue;
    out.push({
      key: `med:${med.id}:${day}`,
      at,
      time: med.reminderTime,
      kind: 'med',
      title: `Time for ${med.title}`,
      body: med.dosage ? `${med.dosage}. Tap to log it.` : 'Tap to log it.'
    });
  }

  for (const r of routines || []) {
    if (!r.active || !r.reminder?.enabled || !r.reminder.time) continue;
    if (r.id === 'rot_wind_down') continue; // handled below, with its own copy
    const at = parseTimeToday(r.reminder.time, now);
    if (at === null) continue;
    out.push({
      key: `routine:${r.id}:${day}`,
      at,
      time: r.reminder.time,
      kind: 'routine',
      title: r.title,
      body: 'Two minutes. Tap to open your day.'
    });
  }

  const windDown = parseTimeToday('21:30', now);
  if (windDown !== null) {
    out.push({
      key: `winddown:${day}`,
      at: windDown,
      time: '21:30',
      kind: 'winddown',
      title: 'Wind-down starts now',
      body: 'Lights down, phone on the sleep tab, 20 quiet minutes.'
    });
  }

  return out.sort((a, b) => a.at - b.at);
}

export function readFired(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(FIRED_KEY) || '{}'); } catch { return {}; }
}

export function markFired(key: string, when: number = Date.now()) {
  const fired = readFired();
  fired[key] = when;
  // keep the store small: drop entries older than 7 days
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  for (const k of Object.keys(fired)) if (fired[k] < cutoff) delete fired[k];
  localStorage.setItem(FIRED_KEY, JSON.stringify(fired));
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!serviceWorkerSupported()) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch {
    return null;
  }
}

export function permissionState(): NotificationPermission | 'unsupported' {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.permission;
}

export async function askPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try { return await Notification.requestPermission(); } catch { return Notification.permission; }
}

/** Show a system notification. Uses the service worker so it also works on Android. */
export async function notify(title: string, body: string, tag = 'wl-reminder'): Promise<'service-worker' | 'window' | 'blocked'> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return 'blocked';
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg && 'showNotification' in reg) {
      await reg.showNotification(title, {
        body,
        tag,
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        data: { url: '/' },
        renotify: false
      } as NotificationOptions);
      return 'service-worker';
    }
  } catch { /* fall through to the window constructor */ }
  try {
    new Notification(title, { body, icon: '/icons/icon-192.png' });
    return 'window';
  } catch {
    return 'blocked';
  }
}

/** How many notifications the service worker is currently showing for this app. */
export async function visibleNotificationCount(): Promise<number> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg || !('getNotifications' in reg)) return 0;
    const list = await reg.getNotifications();
    return list.length;
  } catch { return 0; }
}

export function dueNow(reminders: DueReminder[], now: number = Date.now()): DueReminder[] {
  const fired = readFired();
  return reminders.filter((r) => {
    if (fired[r.key]) return false;
    const ageMin = (now - r.at) / 60000;
    return ageMin >= 0 && ageMin <= FIRE_WINDOW_MIN;
  });
}

export function missedSince(reminders: DueReminder[], now: number = Date.now()): DueReminder[] {
  const fired = readFired();
  return reminders.filter((r) => {
    if (fired[r.key]) return false;
    const ageMin = (now - r.at) / 60000;
    return ageMin > FIRE_WINDOW_MIN && ageMin <= CATCHUP_WINDOW_MIN;
  });
}
