import { INITIAL_NOTIFICATIONS, type AppNotification } from "@/data/notifications";

let notificationsStore: AppNotification[] = [...INITIAL_NOTIFICATIONS];

const delay = (ms = 200) => new Promise((resolve) => window.setTimeout(resolve, ms));

export async function getNotifications(): Promise<AppNotification[]> {
  await delay(180);
  return [...notificationsStore];
}

export async function markNotificationRead(id: string): Promise<AppNotification[]> {
  await delay(120);
  notificationsStore = notificationsStore.map((n) =>
    n.id === id ? { ...n, read: true } : n
  );
  return [...notificationsStore];
}

export async function markAllNotificationsRead(): Promise<AppNotification[]> {
  await delay(150);
  notificationsStore = notificationsStore.map((n) => ({ ...n, read: true }));
  return [...notificationsStore];
}
