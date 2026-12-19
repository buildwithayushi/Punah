export type NotificationType =
  | "request_matched"
  | "new_enquiry"
  | "reservation_update"
  | "status_change";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  time: string;
  read: boolean;
  link?: string;
}

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: "n1",
    type: "request_matched",
    title: "Request matched!",
    body: "Neha at GSMC Hostel just listed Casio fx-991EX (₹600) within your budget.",
    time: "5m ago",
    read: false,
    link: "/listing/lst-2",
  },
  {
    id: "n2",
    type: "new_enquiry",
    title: "New enquiry on your listing",
    body: "Meera asked if BS Grewal Engineering Maths can be picked up at Limbdi Hostel Gate.",
    time: "42m ago",
    read: false,
    link: "/listing/lst-1",
  },
  {
    id: "n3",
    type: "reservation_update",
    title: "Reservation expiring soon",
    body: "Prestige 1.5L Electric Kettle hold expires in 18 hours.",
    time: "3h ago",
    read: true,
    link: "/listing/lst-4",
  },
  {
    id: "n4",
    type: "status_change",
    title: "Listing marked sold",
    body: "JBL Go 3 Portable Bluetooth Speaker was marked sold and removed from search.",
    time: "1d ago",
    read: true,
    link: "/dashboard",
  },
];
