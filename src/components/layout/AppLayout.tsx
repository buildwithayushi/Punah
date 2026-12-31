import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Shield,
} from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import { FullScreenMenu } from "@/components/landing/FullScreenMenu";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notificationsService";
import type { AppNotification } from "@/data/notifications";
import { cn } from "@/lib/utils";

const LazyAdminMenuSwitch = lazy(() =>
  import("@/components/admin/AdminModeUI").then((m) => ({ default: m.AdminMenuSwitch }))
);
const LazyAdminModeBanner = lazy(() =>
  import("@/components/admin/AdminModeUI").then((m) => ({ default: m.AdminModeBanner }))
);

interface AppLayoutProps {
  children: ReactNode;
  title?: string;
}

export function AppLayout({ children, title }: AppLayoutProps) {
  const {
    isLoggedIn,
    user,
    isAdmin,
    adminModeActive,
    adminNotice,
    clearAdminNotice,
    needsOnboarding,
    logout,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchValue, setSearchValue] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshNotifications = useCallback(async () => {
    try {
      const rows = await getNotifications();
      setNotifications(rows);
      setUnreadCount(rows.filter((n) => !n.read).length);
    } catch {
      // Network hiccup: keep the last known list.
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    try {
      setUnreadCount(await getUnreadNotificationCount());
    } catch {
      // Ignore; the next tick retries.
    }
  }, []);

  // Refresh the list whenever the signed-in user or the page changes.
  useEffect(() => {
    if (isLoggedIn) void refreshNotifications();
  }, [isLoggedIn, location.pathname, refreshNotifications]);

  // Poll the unread count every 45s (no Realtime - free-tier friendly). Pause
  // while the tab is hidden and refresh as soon as it comes back.
  useEffect(() => {
    if (!isLoggedIn) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshUnreadCount();
    }, 45000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshUnreadCount();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isLoggedIn, refreshUnreadCount]);

  // Show the unread count in the tab title.
  useEffect(() => {
    const base = title ? `${title} — Punah` : "Punah";
    document.title = unreadCount > 0 ? `(${unreadCount}) ${base}` : base;
  }, [title, unreadCount]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchValue.trim();
    navigate(q ? `/browse?q=${encodeURIComponent(q)}` : "/browse");
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const handleOpenNotification = (n: AppNotification) => {
    setNotifOpen(false);
    if (n.read) return;
    setNotifications((prev) =>
      prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    void markNotificationRead(n.id).catch(() => {});
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate("/");
  };

  return (
    <div className="flex min-h-[100dvh] flex-col sandstone-surface text-charcoal">
      {isAdmin && adminModeActive && (
        <Suspense fallback={null}>
          <LazyAdminModeBanner />
        </Suspense>
      )}
      {adminNotice && (
        <div
          role="status"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900"
        >
          <span>{adminNotice}</span>
          <button
            type="button"
            onClick={clearAdminNotice}
            className="ml-3 font-semibold underline hover:text-maroon"
          >
            Dismiss
          </button>
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-sandstone/80 bg-ivory-pure/95 backdrop-blur-xl shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-1.5 px-2.5 py-2.5 min-[360px]:gap-2 min-[360px]:px-3 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
          <Link to="/" className="min-w-0 shrink-0 min-h-[44px] inline-flex items-center">
            <Wordmark size="sm" tone="dark" showSubtitle />
          </Link>

          {/* Compact Search */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 min-w-0 max-w-md items-center relative"
          >
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-charcoal-muted" aria-hidden="true" />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search books, calculators, cycles..."
              aria-label="Search campus listings"
              className="h-9 w-full rounded-full border border-sandstone bg-ivory pl-9 pr-4 text-base md:text-sm text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
            />
          </form>

          {/* Nav Links */}
          <nav aria-label="App navigation" className="hidden sm:flex items-center gap-1">
            {[
              { label: "Browse", to: "/browse" },
              { label: "Requests", to: "/requests" },
            ].map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                    active ? "bg-maroon text-ivory" : "text-charcoal-soft hover:text-maroon"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1 min-[360px]:gap-1.5 sm:gap-2">
            <Link to="/sell" aria-label="Sell an item" className="shrink-0">
              <Button variant="default" size="sm" className="h-11 w-11 p-0 min-[420px]:w-auto min-[420px]:px-3.5 sm:h-9 rounded-full text-xs sm:text-sm">
                <Plus className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sell an item</span>
                <span className="hidden min-[420px]:inline sm:hidden">Sell</span>
              </Button>
            </Link>

            {isLoggedIn && user ? (
              <>
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen((v) => {
                        const next = !v;
                        if (next) void refreshNotifications();
                        return next;
                      });
                      setProfileOpen(false);
                    }}
                    aria-label="Notifications"
                    className="relative flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-sandstone-light bg-ivory text-charcoal-soft hover:border-maroon hover:text-maroon focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass"
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    {unreadCount > 0 && (
                      <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brass px-1 text-[10px] font-bold text-maroon-deep">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="fixed inset-x-3 top-[68px] sm:inset-x-auto sm:top-full sm:absolute sm:right-0 sm:mt-2 sm:w-80 rounded-2xl border border-sandstone bg-ivory-pure p-3 shadow-heritage z-50">
                      <div className="mb-2 flex items-center justify-between px-1">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-maroon-deep">
                          Notifications
                        </span>
                        <button
                          type="button"
                          onClick={handleMarkAll}
                          className="text-[11px] font-semibold text-brass-dark hover:text-maroon hover:underline"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="space-y-1.5 max-h-72 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-sandstone-light bg-ivory px-3 py-5 text-center text-xs text-charcoal-muted">
                            You&apos;re all caught up.
                          </p>
                        ) : (
                          notifications.slice(0, 5).map((n) => (
                            <Link
                              key={n.id}
                              to={n.link || "/notifications"}
                              onClick={() => handleOpenNotification(n)}
                              className={cn(
                                "block rounded-xl border px-3 py-2 text-xs transition-colors",
                                n.read
                                  ? "border-sandstone-light/60 bg-ivory/70 text-charcoal-muted hover:bg-ivory-warm"
                                  : "border-brass/45 bg-ivory-warm text-charcoal hover:border-brass"
                              )}
                            >
                              <p className="font-semibold text-maroon-deep">{n.title}</p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] opacity-85">
                                {n.body}
                              </p>
                            </Link>
                          ))
                        )}
                      </div>
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="mt-2 block rounded-lg border border-sandstone-light/80 py-1.5 text-center font-mono text-[10.5px] uppercase tracking-[0.14em] text-maroon hover:bg-ivory-warm transition-colors"
                      >
                        View all notifications
                      </Link>
                    </div>
                  )}
                </div>

                {/* Profile Avatar Menu */}
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen((v) => !v);
                      setNotifOpen(false);
                    }}
                    aria-label="Open profile menu"
                    className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center overflow-hidden rounded-full border border-brass/50 bg-maroon text-xs font-semibold text-brass-pale ring-1 ring-brass/25 hover:bg-maroon-deep transition-colors"
                  >
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      user.initials
                    )}
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-sandstone bg-ivory-pure p-2 shadow-heritage z-50">
                      <div className="border-b border-sandstone-light px-3 py-2">
                        <p className="truncate font-editorial text-lg font-semibold leading-tight text-maroon-deep">
                          {user.name}
                        </p>
                        <p className="truncate text-[11px] text-charcoal-muted">
                          {user.hostelName || user.departmentName || user.email}
                        </p>
                      </div>
                      {needsOnboarding && (
                        <Link
                          to="/onboarding"
                          onClick={() => setProfileOpen(false)}
                          className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-brass-dark hover:bg-ivory-warm"
                        >
                          Complete your profile
                        </Link>
                      )}
                      <Link
                        to="/dashboard"
                        onClick={() => setProfileOpen(false)}
                        className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-charcoal-soft hover:bg-ivory-warm hover:text-maroon"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" />
                        Dashboard
                      </Link>
                      {isAdmin && (
                        <>
                          <Link
                            to="/admin"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-charcoal-soft hover:bg-ivory-warm hover:text-maroon"
                          >
                            <Shield className="h-3.5 w-3.5" />
                            Admin panel
                          </Link>
                          <Suspense fallback={null}>
                            <LazyAdminMenuSwitch onDone={() => setProfileOpen(false)} />
                          </Suspense>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-maroon hover:bg-maroon/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Log out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link to="/login" className="shrink-0">
                <Button variant="ghost" size="sm" className="h-11 sm:h-9 rounded-full px-3 sm:px-4">
                  Login
                </Button>
              </Link>
            )}

            <button
              ref={menuTriggerRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open full navigation menu"
              aria-expanded={menuOpen}
              className="sm:hidden shrink-0 flex h-11 w-11 items-center justify-center rounded-full border border-sandstone-light bg-ivory text-charcoal transition-colors hover:border-maroon/40 hover:bg-ivory-warm"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <FullScreenMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        returnFocusRef={menuTriggerRef}
      />

      <main className="flex-1 min-w-0">{children}</main>
      <SiteFooter />
    </div>
  );
}
