import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Filter, MessageSquareOff, Radio, Search, Sparkles, XCircle } from "lucide-react";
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
      className="bg-ivory-pure relative overflow-hidden border-b border-sandstone-light py-20 sm:py-26 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-sandstone bg-ivory px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-brass-dark">
            <MessageSquareOff className="h-3.5 w-3.5 text-maroon" />
            03 / Why Punah Exists
          </span>

          <h2 className="mt-5 font-editorial text-5xl sm:text-6xl font-medium leading-[1.06] tracking-[-0.02em] text-maroon-deep">
            What if every listing had a{" "}
            <span className="italic text-maroon-soft">home?</span>
          </h2>

          <p className="mt-4 text-base sm:text-[17px] text-charcoal-soft max-w-xl mx-auto">
            Stop scrolling 300 messages to find one calculator. One organized feed, live availability, zero buried posts.
          </p>

          <div className="mt-8 inline-flex rounded-full border border-sandstone bg-ivory p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setView("problem")}
              className={cn(
                "rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition-all",
                view === "problem" ? "bg-maroon-deep text-ivory" : "text-charcoal-soft hover:text-maroon"
              )}
            >
              WhatsApp Groups
            </button>
            <button
              type="button"
              onClick={() => setView("solution")}
              className={cn(
                "rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition-all",
                view === "solution" ? "bg-maroon text-ivory" : "text-charcoal-soft hover:text-maroon"
              )}
            >
              Punah Feed
            </button>
          </div>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2 min-w-0">
          <div
            className={cn(
              "min-w-0 overflow-hidden rounded-2xl border p-5 sm:p-6 transition-all duration-300",
              view === "problem"
                ? "border-maroon/50 bg-ivory shadow-heritage"
                : "border-sandstone-light bg-ivory/70 opacity-85"
            )}
          >
            <div className="flex items-center justify-between border-b border-sandstone-light pb-3.5">
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-maroon-soft" />
                <span className="font-editorial text-xl font-semibold text-maroon-deep">
                  Unstructured Chat Chaos
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-charcoal-muted">
                Sample chat
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {PROBLEM_MESSAGES.map((msg, i) => (
                <div
                  key={i}
                  className={cn(
                    "rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm",
                    msg.sold
                      ? "border-maroon/30 bg-maroon/[0.06] text-maroon-deep"
                      : "border-sandstone-light bg-ivory-pure text-charcoal-soft"
                  )}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-charcoal-muted mb-0.5">
                    <span>{msg.sender}</span>
                    <span>{msg.time}</span>
                  </div>
                  <p className={msg.sold ? "text-maroon font-medium" : "text-charcoal"}>{msg.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div
            className={cn(
              "min-w-0 overflow-hidden rounded-2xl border p-5 sm:p-6 transition-all duration-300",
              view === "solution"
                ? "border-brass/75 bg-ivory shadow-heritage"
                : "border-sandstone-light bg-ivory/70 opacity-85"
            )}
          >
            <div className="flex items-center justify-between border-b border-sandstone-light pb-3.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-river" />
                <span className="font-editorial text-xl font-semibold text-maroon-deep">
                  Punah Structured Feed
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-river px-2.5 py-0.5 text-[10px] font-semibold text-ivory">
                Sample
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0.85, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="mt-4 space-y-3"
              >
                {CLEAN_LISTINGS.map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center justify-between gap-3 rounded-xl border border-sandstone-light bg-ivory-pure px-4 py-3.5 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-editorial text-lg font-semibold text-charcoal">{item.title}</p>
                      <p className="mt-0.5 text-xs text-charcoal-muted">
                        {item.hostel} Hostel · Sample listing
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-semibold tabular-nums text-maroon-deep">{item.price}</p>
                      <span
                        className={cn(
                          "mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          item.status === "Available" ? "bg-river text-ivory" : "bg-maroon-deep text-brass-pale"
                        )}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-sandstone-light pt-4">
              {SOLUTION_CHIPS.map((chip, idx) => {
                const Icon = CHIP_ICONS[idx] ?? Filter;
                return (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1.5 rounded-full border border-sandstone-light bg-ivory-warm px-3 py-1 text-xs font-medium text-charcoal-soft"
                  >
                    <Icon className="h-3.5 w-3.5 text-brass-dark" />
                    {chip}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
