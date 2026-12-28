import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export interface ToastMessage {
  id: string;
  tone: "success" | "error" | "warning" | "info";
  title: string;
  description?: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

/**
 * Presentational Punah toast stack ported from punah-reference.
 * Decoupled from any context so callers pass real app notifications/feedback.
 */
export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.tone === "success"
              ? CheckCircle2
              : toast.tone === "error" || toast.tone === "warning"
              ? AlertCircle
              : Info;
          const borderAccent =
            toast.tone === "success"
              ? "border-river/60"
              : toast.tone === "error"
              ? "border-maroon/80"
              : "border-brass/70";

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${borderAccent} bg-maroon-darker/95 px-4 py-3.5 text-ivory shadow-heritage backdrop-blur-md`}
            >
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  toast.tone === "success"
                    ? "text-emerald-300"
                    : toast.tone === "error"
                    ? "text-rose-300"
                    : "text-brass-pale"
                }`}
              />
              <div className="flex-1 text-sm">
                <div className="font-semibold text-ivory">{toast.title}</div>
                {toast.description && (
                  <div className="mt-0.5 text-xs text-ivory/75">
                    {toast.description}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="text-ivory/50 hover:text-ivory"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
