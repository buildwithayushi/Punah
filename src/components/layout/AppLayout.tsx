import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Shield,
} from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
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

interface AppLayoutProps {
  children: ReactNode;
  title?: string;
}

export function AppLayout({ children, title }: AppLayoutProps) {
  const { isLoggedIn, user, role, needsOnboarding, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchValue, setSearchValue] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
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
    const base = title ? `${title} — SpotDeal` : "SpotDeal";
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
    <div className="flex min-h-screen flex-col bg-[#09090B] text-[#FAFAFA]">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090B]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <Wordmark size="sm" />
          </Link>

          {/* Compact Search */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-md items-center relative"
          >
            <Search
              className="pointer-events-none absolute left-3 h-4 w-4 text-[#71717a]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search books, calculators, cycles..."
              aria-label="Search campus listings"
              className="h-9 w-full rounded-full border border-white/[0.08] bg-[#121215]/90 pl-9 pr-4 text-xs sm:text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#10B981] focus:outline-none"
            />
          </form>

          {/* Nav Links */}
          <nav
            aria-label="App navigation"
            className="hidden sm:flex items-center gap-1"
          >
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
                    active
                      ? "bg-white/10 text-white"
                      : "text-[#a1a1aa] hover:text-white"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Link to="/sell">
              <Button
                variant="gradient"
                size="sm"
                className="h-9 rounded-full px-3.5 text-xs sm:text-sm"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sell an item</span>
                <span className="sm:hidden">Sell</span>
              </Button>
            </Link>

            {isLoggedIn && user ? (
              <>
                {/* Notifications Bell Dropdown */}
                <div className="relative">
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
                    className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-[#121215] text-[#A1A1AA] hover:border-white/25 hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#10B981] px-1 text-[10px] font-bold text-[#FAFAFA]">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-white/[0.08] bg-[#121215]/95 p-3 shadow-2xl backdrop-blur-xl">
                      <div className="mb-2 flex items-center justify-between px-1">
                        <span className="text-xs font-semibold text-[#FAFAFA]">
                          Notifications
                        </span>
                        <button
                          type="button"
                          onClick={handleMarkAll}
                          className="text-[11px] text-[#A1A1AA] hover:underline"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="space-y-1.5 max-h-72 overflow-y-auto">
                        {notifications.slice(0, 5).map((n) => (
                          <Link
                            key={n.id}
                            to={n.link || "/notifications"}
                            onClick={() => handleOpenNotification(n)}
                            className={cn(
                              "block rounded-xl px-3 py-2 text-xs transition-colors",
                              n.read
                                ? "bg-white/[0.02] text-[#A1A1AA]"
                                : "bg-[#10B981]/25 text-[#FAFAFA]"
                            )}
                          >
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-0.5 line-clamp-2 text-[11px] opacity-85">
                              {n.body}
                            </p>
                          </Link>
                        ))}
                      </div>
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="mt-2 block rounded-lg py-1.5 text-center text-xs font-medium text-[#A1A1AA] hover:bg-white/[0.04]"
                      >
                        View all notifications
                      </Link>
                    </div>
                  )}
                </div>

                {/* Profile Avatar Menu */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen((v) => !v);
                      setNotifOpen(false);
                    }}
                    aria-label="Open profile menu"
                    className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#10B981] to-[#059669] text-xs font-bold text-[#FAFAFA] ring-1 ring-white/20"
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
                    <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-white/[0.08] bg-[#121215]/95 p-2 shadow-2xl backdrop-blur-xl">
                      <div className="border-b border-white/[0.08] px-3 py-2">
                        <p className="truncate text-xs font-semibold text-[#FAFAFA]">
                          {user.name}
                        </p>
                        <p className="truncate text-[11px] text-[#a1a1aa]">
                          {user.hostelName || user.departmentName || user.email}
                        </p>
                      </div>
                      {needsOnboarding && (
                        <Link
                          to="/onboarding"
                          onClick={() => setProfileOpen(false)}
                          className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#fdba74] hover:bg-[#10B981]/10"
                        >
                          Complete your profile
                        </Link>
                      )}
                      <Link
                        to="/dashboard"
                        onClick={() => setProfileOpen(false)}
                        className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#e4e4e7] hover:bg-white/[0.06]"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" />
                        Dashboard
                      </Link>
                      {role === "admin" && (
                        <Link
                          to="/admin"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#e4e4e7] hover:bg-white/[0.06]"
                        >
                          <Shield className="h-3.5 w-3.5" />
                          Admin panel
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#fca5a5] hover:bg-[#ef4444]/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Log out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link to="/login">
                <Button variant="ghost" size="sm" className="h-9 rounded-full">
                  Login
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
