import { AnimatePresence, motion } from "framer-motion";
import { BellRing } from "lucide-react";

interface ToastNotificationProps {
  visible: boolean;
  message: string;
  reduced: boolean;
}

export function ToastNotification({
  visible,
  message,
  reduced,
}: ToastNotificationProps) {
  return (
    <div aria-live="polite" className="min-h-[60px] mt-4">
      <AnimatePresence>
        {visible && (
          <motion.div
            key="match-toast"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: reduced ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-start gap-3 rounded-xl border border-[#22c55e]/40 bg-[#0b1f14]/90 px-4 py-3 text-left shadow-[0_14px_36px_-12px_rgba(34,197,94,0.45)] backdrop-blur-md will-change-transform"
          >
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#22c55e]/20 text-[#4ade80]">
              <BellRing className="h-4 w-4" />
            </div>
            <p className="text-xs sm:text-sm font-medium leading-snug text-[#ecfdf5]">
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
