import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Filter,
  MessageSquareOff,
  Radio,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";
import { SOLUTION_CHIPS } from "@/data/problemSolutionData";
import { cn } from "@/lib/utils";

const PROBLEM_MESSAGES = [
  { sender: "Rohan (Limbdi)", text: "Selling Casio fx-991EX ₹600 DM", time: "10:12" },
  { sender: "Ananya", text: "Does anyone have a spare mattress?", time: "10:14" },
  { sender: "Vikram", text: "Is the cycle still available??", time: "10:19" },
  { sender: "Rohan (Limbdi)", text: "Sorry sold 2 hrs ago", time: "11:04", sold: true },
  { sender: "Kabir", text: "Bro anyone selling lab coat size L?", time: "11:08" },
];

const CLEAN_LISTINGS = [
  { title: "Casio fx-991EX Scientific Calculator", hostel: "Limbdi", price: "₹600", status: "Available" },
  { title: "Hero Sprint 26T Geared Cycle", hostel: "Rajputana", price: "₹3,200", status: "Available" },
  { title: "Engineering Drawing Kit (Complete)", hostel: "P.C. Ray", price: "₹450", status: "Reserved" },
];

const CHIP_ICONS = [Search, Radio, Sparkles];

export function ProblemSolutionSection() {
  const [view, setView] = useState<"problem" | "solution">("solution");

  return (
    <section
      id="problem-solution"
      className="relative overflow-hidden border-t border-white/[0.06] bg-[#09090B] py-20 sm:py-28 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#121215] px-3.5 py-1 text-xs font-medium text-[#A1A1AA]">
            <MessageSquareOff className="h-3.5 w-3.5 text-[#10B981]" />
            Why SpotDeal exists
          </span>

          <h2
            className="mt-5 font-display font-bold leading-[1.12] tracking-[-0.03em] text-[#FAFAFA]"
            style={{ fontSize: "clamp(2rem, 4.2vw, 3.4rem)" }}
          >
            What if every listing had a{" "}
            <span className="text-[#10B981]">home?</span>
          </h2>

          <p className="mt-4 text-base sm:text-lg text-[#A1A1AA] max-w-xl mx-auto">
            Stop scrolling 300 messages to find one calculator. One organized feed, live availability, zero buried posts.
          </p>

          {/* Interactive Comparison Switch */}
          <div className="mt-8 inline-flex rounded-full border border-white/[0.08] bg-[#121215] p-1">
            <button
              type="button"
              onClick={() => setView("problem")}
              className={cn(
                "rounded-full px-5 py-2 text-xs sm:text-sm font-medium transition-all",
                view === "problem"
                  ? "bg-white/[0.1] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              )}
            >
              WhatsApp Groups
            </button>
            <button
              type="button"
              onClick={() => setView("solution")}
              className={cn(
                "rounded-full px-5 py-2 text-xs sm:text-sm font-medium transition-all",
                view === "solution"
                  ? "bg-[#FAFAFA] text-[#09090B]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              )}
            >
              SpotDeal Feed
            </button>
          </div>
        </motion.div>

        {/* Comparison Canvas */}
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Problem Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "rounded-2xl border p-5 sm:p-6 transition-all duration-300",
              view === "problem"
                ? "border-[#EF4444]/35 bg-[#121215]"
                : "border-white/[0.06] bg-[#0D0D10] opacity-70"
            )}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-[#EF4444]" />
                <span className="text-sm font-semibold text-[#FAFAFA]">
                  Unstructured Chat Chaos
                </span>
              </div>
              <span className="text-[11px] text-[#71717A]">312 unread</span>
            </div>

            <div className="mt-4 space-y-2.5">
              {PROBLEM_MESSAGES.map((msg, i) => (
                <div
                  key={i}
                  className={cn(
                    "rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm",
                    msg.sold
                      ? "border-[#EF4444]/25 bg-[#EF4444]/[0.06] text-[#FCA5A5]"
                      : "border-white/[0.05] bg-[#18181B]/70 text-[#A1A1AA]"
                  )}
                >
                  <div className="flex items-center justify-between text-[11px] text-[#71717A] mb-0.5">
                    <span>{msg.sender}</span>
                    <span>{msg.time}</span>
                  </div>
                  <p className={msg.sold ? "text-[#FCA5A5] font-medium" : "text-[#E4E4E7]"}>
                    {msg.text}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Solution Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "rounded-2xl border p-5 sm:p-6 transition-all duration-300",
              view === "solution"
                ? "border-[#10B981]/40 bg-[#121215] shadow-[0_24px_60px_-28px_rgba(16,185,129,0.18)]"
                : "border-white/[0.08] bg-[#0D0D10] opacity-75"
            )}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                <span className="text-sm font-semibold text-[#FAFAFA]">
                  SpotDeal Structured Marketplace
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#10B981]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                Live
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0.85, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24 }}
                className="mt-4 space-y-3"
              >
                {CLEAN_LISTINGS.map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#18181B]/70 px-4 py-3.5 transition-colors hover:border-white/[0.14]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#FAFAFA]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#A1A1AA]">
                        {item.hostel} Hostel · Verified student
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-display text-sm font-bold text-[#FAFAFA]">
                        {item.price}
                      </p>
                      <span
                        className={cn(
                          "mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          item.status === "Available"
                            ? "bg-[#10B981]/12 text-[#10B981]"
                            : "bg-[#F59E0B]/12 text-[#F59E0B]"
                        )}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>

            {/* Solution Chips */}
            <div className="mt-5 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
              {SOLUTION_CHIPS.map((chip, idx) => {
                const Icon = CHIP_ICONS[idx] ?? Filter;
                return (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#09090B] px-3 py-1 text-xs font-medium text-[#A1A1AA]"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#10B981]" />
                    {chip}
                  </span>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
