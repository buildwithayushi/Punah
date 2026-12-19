// Type for in-app notifications. Rows are written by the SECURITY DEFINER
// functions and read via src/services/notificationsService.ts.

export type NotificationType =
  | "request_matched"
  | "new_enquiry"
  | "reservation_update"
  | "status_change"
  | string;

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  time: string;
  read: boolean;
  link?: string;
  createdAt: string;
}
