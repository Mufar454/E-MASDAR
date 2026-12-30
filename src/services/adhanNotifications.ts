import { LocalNotifications } from '@capacitor/local-notifications';

const CHANNEL_ID = 'adzan-channel';
const GROUP_KEY = 'masdar-adhan-notif';

export interface AdhanSchedule {
  id: number;
  title: string;
  body: string;
  at: Date;
}

export async function requestAdhanPermission(): Promise<boolean> {
  try {
    const perm = await LocalNotifications.requestPermissions();
    return perm.display === 'granted';
  } catch {
    return false;
  }
}

export async function scheduleAdhanNotifications(items: AdhanSchedule[]): Promise<void> {
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Adzan MASDAR',
      description: 'Pengingat waktu sholat',
      importance: 5,
      visibility: 1,
      sound: 'adzan',
    }).catch(() => {});
  } catch { /* channel may exist */ }

  const now = Date.now();
  const toSchedule = items.filter((i) => i.at.getTime() > now + 5000);
  if (!toSchedule.length) return;

  await LocalNotifications.schedule({
    notifications: toSchedule.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      schedule: { at: n.at, allowWhileIdle: true },
      channelId: CHANNEL_ID,
      group: GROUP_KEY,
      smallIcon: 'ic_stat_icon_config_sample',
      sound: 'adzan',
    })),
  });
}

export async function cancelAllAdhanNotifications(): Promise<void> {
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    }
  } catch { /* ignore */ }
}

export async function isAdhanPermissionGranted(): Promise<boolean> {
  try {
    const perm = await LocalNotifications.checkPermissions();
    return perm.display === 'granted';
  } catch {
    return false;
  }
}
