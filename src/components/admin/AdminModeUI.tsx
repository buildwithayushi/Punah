import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Loader2, Shield, ShieldAlert, Trash2, Undo2, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiClientError } from "@/lib/api";
import {
  REMOVAL_REASONS,
  adminRemoveListing,
  adminRemoveRequest,
  adminRestoreListing,
  adminRestoreRequest,
  enterAdminMode,
  exitAdminMode,
  type RemovalReason,
} from "@/services/adminService";
import { cn } from "@/lib/utils";

function formatCountdown(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function AdminMenuSwitch({ onDone }: { onDone?: () => void }) {
  const {
    isAdmin,
    adminModeActive,
    setAdminModeState,
    handleAdminModeExpired,
  } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  if (!isAdmin) return null;

  const handleToggle = async () => {
    setBusy(true);
    setError(null);
    try {
      if (adminModeActive) {
        await exitAdminMode();
        setAdminModeState(false, null);
        onDone?.();
      } else {
        const res = await enterAdminMode();
        setAdminModeState(res.adminModeActive, res.adminModeUntil);
        onDone?.();
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "REAUTH_REQUIRED") {
        setError("Session over 12h old — sign in again.");
        setTimeout(() => {
          onDone?.();
          navigate("/login");
        }, 1200);
      } else if (err instanceof ApiClientError && err.code === "ADMIN_MODE_EXPIRED") {
        handleAdminModeExpired();
      } else {
        setError(err instanceof Error ? err.message : "Could not toggle admin mode.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-t border-sandstone-light mt-1 pt-1">
      <button
        type="button"
        role="switch"
        aria-checked={adminModeActive}
        disabled={busy}
        onClick={handleToggle}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium text-charcoal-soft hover:bg-ivory-warm hover:text-maroon"
      >
        <span className="inline-flex items-center gap-2">
          <Shield className={cn("h-3.5 w-3.5", adminModeActive ? "text-red-700" : "text-brass-dark")} />
          Admin mode
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
            adminModeActive ? "bg-red-700" : "bg-sandstone"
          )}
        >
          <span
            className={cn(
              "inline-block h-3.5 w-3.5 rounded-full bg-ivory-pure shadow transition-transform",
              adminModeActive ? "translate-x-[18px]" : "translate-x-[3px]"
            )}
          />
        </span>
      </button>
      {error && (
        <p className="px-3 pb-1.5 text-[11px] text-red-700">{error}</p>
      )}
    </div>
  );
}

export function AdminModeBanner() {
  const { isAdmin, adminModeActive, adminModeUntil, setAdminModeState, handleAdminModeExpired } = useAuth();
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!adminModeActive || !adminModeUntil) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [adminModeActive, adminModeUntil]);

  if (!isAdmin || !adminModeActive || !adminModeUntil) return null;

  const remaining = adminModeUntil - now;

  const handleExit = async () => {
    setBusy(true);
    try {
      await exitAdminMode();
      setAdminModeState(false, null);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "ADMIN_MODE_EXPIRED") {
        handleAdminModeExpired();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 border-b border-red-900/30 bg-red-800 px-3 py-1.5 text-ivory shadow-sm"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-200" aria-hidden="true" />
          <span>ADMIN MODE</span>
          <span className="rounded-full bg-red-950/60 px-2 py-0.5 tabular-nums text-amber-100">
            {formatCountdown(remaining)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleExit}
          disabled={busy}
          className="inline-flex min-h-[32px] items-center rounded-full border border-ivory/40 bg-red-900/70 px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ivory hover:bg-ivory hover:text-red-900 transition-colors"
        >
          {busy ? "Exiting..." : "Exit"}
        </button>
      </div>
    </div>
  );
}

export function AdminRemoveButton({
  onClick,
  label = "Remove",
  className,
}: {
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-full border border-red-700/40 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-700 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600",
        className
      )}
    >
      <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export interface RemoveTarget {
  type: "listing" | "request";
  id: string;
  title: string;
}

export function AdminRemoveDialog({
  target,
  onClose,
  onRemoved,
}: {
  target: RemoveTarget | null;
  onClose: () => void;
  onRemoved: (info: {
    target: RemoveTarget;
    reason: string;
    adminModeUntil?: number;
  }) => void;
}) {
  const { setAdminModeState, handleAdminModeExpired } = useAuth();
  const [reason, setReason] = useState<RemovalReason>("Prohibited item");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    setReason("Prohibited item");
    setNote("");
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target, busy, onClose]);

  if (!target || typeof document === "undefined") return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res =
        target.type === "listing"
          ? await adminRemoveListing(target.id, reason, note)
          : await adminRemoveRequest(target.id, reason, note);
      if (res.adminModeUntil) setAdminModeState(true, res.adminModeUntil);
      onRemoved({
        target,
        reason: res.removalReason ?? reason,
        adminModeUntil: res.adminModeUntil,
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "ADMIN_MODE_EXPIRED") {
        handleAdminModeExpired();
        onClose();
      } else {
        setError(err instanceof Error ? err.message : "Could not remove item.");
      }
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[130] flex items-end justify-center bg-maroon-darker/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-remove-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-sandstone bg-ivory-pure p-5 sm:p-6 shadow-heritage sm:rounded-2xl"
        style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-sandstone-light pb-3">
          <h2 id="admin-remove-title" className="font-editorial text-2xl font-semibold text-red-900">
            Remove {target.type}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close dialog"
            className="flex h-10 w-10 items-center justify-center rounded-full text-charcoal-muted hover:bg-ivory-warm hover:text-maroon"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-sm text-charcoal-soft [overflow-wrap:anywhere]">
          Soft-remove <strong className="text-maroon-deep">{target.title}</strong>. The owner will be notified with the reason and can contact the admin.
        </p>

        {error && (
          <p role="alert" className="mb-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </p>
        )}

        <form onSubmit={handleConfirm} className="space-y-4">
          <div>
            <label htmlFor="admin-remove-reason" className="mb-1 block text-xs font-semibold text-charcoal-soft">
              Reason (required)
            </label>
            <select
              id="admin-remove-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as RemovalReason)}
              className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-3 text-base sm:text-sm text-charcoal focus:border-red-700 focus:outline-none"
            >
              {REMOVAL_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admin-remove-note" className="mb-1 block text-xs font-semibold text-charcoal-soft">
              Optional note ({note.length}/200)
            </label>
            <textarea
              id="admin-remove-note"
              rows={2}
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add helpful context for the owner..."
              className="w-full rounded-xl border border-sandstone bg-ivory p-3 text-base sm:text-sm text-charcoal placeholder:text-charcoal-light focus:border-red-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="min-h-[44px] flex-1 rounded-full border border-sandstone bg-ivory px-4 text-sm font-medium text-charcoal hover:bg-ivory-warm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm remove
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

export function AdminUndoToast({
  target,
  onUndone,
  onDismiss,
}: {
  target: RemoveTarget | null;
  onUndone: (target: RemoveTarget) => void;
  onDismiss: () => void;
}) {
  const { setAdminModeState, handleAdminModeExpired } = useAuth();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!target) return;
    const t = window.setTimeout(onDismiss, 10_000);
    return () => window.clearTimeout(t);
  }, [target, onDismiss]);

  if (!target || typeof document === "undefined") return null;

  const handleUndo = async () => {
    setBusy(true);
    try {
      const res =
        target.type === "listing"
          ? await adminRestoreListing(target.id, "Undo from toast")
          : await adminRestoreRequest(target.id, "Undo from toast");
      if (res.adminModeUntil) setAdminModeState(true, res.adminModeUntil);
      onUndone(target);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "ADMIN_MODE_EXPIRED") {
        handleAdminModeExpired();
      }
      onDismiss();
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-[140] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-brass/40 bg-maroon-darker px-4 py-3 text-xs text-ivory shadow-heritage"
    >
      <span className="min-w-0 truncate">
        Removed {target.type}: <strong>{target.title}</strong>
      </span>
      <button
        type="button"
        onClick={handleUndo}
        disabled={busy}
        className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-brass px-3 py-1 font-semibold text-maroon-deep hover:bg-brass-light"
      >
        <Undo2 className="h-3.5 w-3.5" />
        {busy ? "..." : "Undo"}
      </button>
    </div>,
    document.body
  );
}
