// Type for in-app notifications. Rows are written ONLY by the SECURITY DEFINER
// database functions / triggers and read via src/services/notificationsService.ts.
// The client never inserts a notification.

export type NotificationType =
  | "reservation_created"
  | "reservation_cancelled"
  | "reservation_expired"
  | "reservation_extended"
  | "marked_sold"
  | "confirm_received_request"
  | "request_matched"
  | "i_have_this"
  | "listing_still_available_check"
  | "new_message"
  | "report_update"
  | string;

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  time: string;
  read: boolean;
  /** Deep link to the listing / reservation / request this is about. */
  link?: string;
  /** Listing / reservation / request / report ids, when present in payload. */
  listingId?: string;
  reservationId?: string;
  requestId?: string;
  reportId?: string;
  /** Inline action buttons a notification offers, e.g. ["yes","no"]. */
  actions?: string[];
  createdAt: string;
}
