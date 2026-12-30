import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { EmptyState } from "@/components/states/StateViews";
import { Button } from "@/components/ui/button";
import type { AppNotification } from "@/data/notifications";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notificationsService";
import { cn } from "@/lib/utils";

export function NotificationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<AppNotification[]>([]);

  useEffect(() => {
    getNotifications().then(setItems);
  }, []);

  // Mark read, then follow the deep link (listing / request) if there is one.
  const handleOpen = async (n: AppNotification) => {
    if (!n.read) {
      await markNotificationRead(n.id);
      setItems((prev) =>
        prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
      );
    }
    if (n.link) navigate(n.link);
  };

  const handleRead = async (id: string) => {
    await markNotificationRead(id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleReadAll = async () => {
    await markAllNotificationsRead();
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <AppLayout title="Notifications">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sandstone-light pb-5 mb-6">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-brass-dark">
              Activity Feed
            </div>
            <h1 className="mt-1 font-editorial text-4xl font-semibold text-maroon-deep">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-charcoal-muted">
              Request matches, enquiries, and live status updates.
            </p>
          </div>
          <Button variant="ghost" size="sm" className="rounded-full" onClick={handleReadAll}>
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        </div>

        {items.length === 0 ? (
          <EmptyState
            title="All caught up"
            description="New request matches and enquiries will show up here."
          />
        ) : (
          <div className="space-y-3">
            {items.map((n) => (
              <div
                key={n.id}
                onClick={() => (n.link ? handleOpen(n) : handleRead(n.id))}
                className={cn(
                  "cursor-pointer rounded-2xl border p-4 transition-colors",
                  n.read
                    ? "border-sandstone-light bg-ivory-pure/80 hover:bg-ivory-pure"
                    : "border-brass/60 bg-ivory-warm shadow-card"
                )}
              >
                <div className="flex items-start gap-3">
                  <Bell className="mt-0.5 h-4 w-4 shrink-0 text-brass-dark" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-editorial text-lg font-semibold text-maroon-deep">
                        {n.title}
                      </p>
                      <span className="font-mono text-[10.5px] text-charcoal-muted">
                        {n.time}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-soft">{n.body}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
