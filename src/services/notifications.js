import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@notif_settings';

// ── Persistence ───────────────────────────────────────────────────────────────

export async function getNotifSettings() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { enabled: false, time: '09:00' };
  } catch {
    return { enabled: false, time: '09:00' };
  }
}

export async function saveNotifSettings(settings) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

// ── Mobile (expo-notifications) ───────────────────────────────────────────────

async function scheduleMobile(time) {
  const Notifications = require('expo-notifications');

  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return false;

  // Annule tous les rappels existants
  await Notifications.cancelAllScheduledNotificationsAsync();

  const [hours, minutes] = time.split(':').map(Number);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'RESET SOS 🧘',
      body: 'C\'est le moment de ta séance RESET quotidienne.',
      sound: true,
    },
    trigger: {
      type: 'calendar',
      repeats: true,
      hour: hours,
      minute: minutes,
    },
  });

  return true;
}

async function cancelMobile() {
  const Notifications = require('expo-notifications');
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// ── Web (Notification API + setTimeout) ──────────────────────────────────────

function msUntilNextTime(time) {
  const [hours, minutes] = time.split(':').map(Number);
  const now = new Date();
  const target = new Date();
  target.setHours(hours, minutes, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  return target - now;
}

let webTimerId = null;

function scheduleWebTimer(time) {
  if (webTimerId) clearTimeout(webTimerId);

  function fire() {
    if (Notification.permission === 'granted') {
      new Notification('RESET SOS 🧘', {
        body: 'C\'est le moment de ta séance RESET quotidienne.',
        icon: '/reset-sos/assets/logo_reset.png',
        badge: '/reset-sos/assets/logo_reset.png',
      });
    }
    // Reprogramme pour le lendemain
    webTimerId = setTimeout(fire, 24 * 60 * 60 * 1000);
  }

  webTimerId = setTimeout(fire, msUntilNextTime(time));
}

async function scheduleWeb(time) {
  if (!('Notification' in window)) return false;

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return false;

  scheduleWebTimer(time);
  return true;
}

function cancelWeb() {
  if (webTimerId) { clearTimeout(webTimerId); webTimerId = null; }
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function enableNotifications(time) {
  if (Platform.OS === 'web') return scheduleWeb(time);
  return scheduleMobile(time);
}

export async function disableNotifications() {
  if (Platform.OS === 'web') cancelWeb();
  else await cancelMobile();
}

// Appelé au démarrage de l'app pour restaurer le timer web
export async function restoreWebNotifications() {
  if (Platform.OS !== 'web') return;
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  const { enabled, time } = await getNotifSettings();
  if (enabled) scheduleWebTimer(time);
}
