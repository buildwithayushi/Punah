import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Plus, X } from "lucide-react";

interface GuideRow {
  num: string;
  title: string;
  sanskrit: string;
  tags: string[];
  col1: Array<{ lead: string; text: string }>;
  col2: Array<{ lead: string; text: string }>;
}

const GUIDE_ROWS: GuideRow[] = [
  {
    num: "(01)",
    title: "Where to meet",
    sanskrit: "स्थानम्",
    tags: ["HOSTEL GATES", "LIBRARY STEPS", "DAYLIGHT"],
    col1: [
      {
        lead: "Hostel gates & entrances",
        text: "— never inside a room, never share a room number in public.",
      },
      {
        lead: "Central Library steps",
        text: "and the Lecture Theatre Complex (LTC) for daytime exchanges.",
      },
    ],
    col2: [
      {
        lead: "VT — Vishwanath Temple gate",
        text: "for cycles, study chairs, and larger furniture.",
      },
      {
        lead: "",
        text: "Prefer daylight and a spot where other students are around.",
      },
    ],
  },
  {
    num: "(02)",
    title: "How reservations & limits work",
    sanskrit: "कालः",
    tags: ["24H PENDING", "48H ACCEPTED", "MAX 3 HOLDS"],
    col1: [
      {
        lead: "Pending hold window",
        text: "lasts 24 hours; once the seller accepts, it extends to 48 hours.",
      },
      {
        lead: "Fair student limits",
        text: "— max 3 active holds, 3 per item, 3 per seller, and 3 per day (IST).",
      },
    ],
    col2: [
      {
        lead: "No ghosting",
        text: "— release your hold if your plans change so fellow students can buy.",
      },
      {
        lead: "Automatic expiry",
        text: "frees expired holds back to available automatically.",
      },
    ],
  },
  {
    num: "(03)",
    title: "Inspect before paying",
    sanskrit: "निरीक्षणम्",
    tags: ["ZERO CUT", "CHECK FIRST", "DIRECT PAY"],
    col1: [
      {
        lead: "Test in person",
        text: "— check brakes on cycles, heat on kettles, and screens/buttons on electronics.",
      },
      {
        lead: "Zero platform commission",
        text: "— Punah never handles payments or adds markups.",
      },
    ],
    col2: [
      {
        lead: "No advance transfers",
        text: "— pay directly only after inspecting the item in your hands.",
      },
      {
        lead: "Reviews unlock after sale",
        text: "so campus feedback stays tied to real handoffs.",
      },
    ],
  },
  {
    num: "(04)",
    title: "Privacy & campus-only access",
    sanskrit: "गोपनम्",
    tags: ["@ITBHU.AC.IN", "VERIFIED", "REPORT FLOW"],
    col1: [
      {
        lead: "Institute Google sign-in",
        text: "keeps the feed strictly restricted to IIT (BHU) students.",
      },
      {
        lead: "Independent student initiative",
        text: "— not an official IIT (BHU) website or service.",
      },
    ],
    col2: [
      {
        lead: "Report anything suspicious",
        text: "from any live listing page using the built-in Report flow.",
      },
      {
        lead: "Buyer requests",
        text: "live on /requests with keyword-based matching for open needs.",
      },
    ],
  },
];

/**
 * Exact (06) CAMPUS GUIDE · परिसरः accordion section from muse.ai preview (Img 5).
 */
export function CampusGuideAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      id="trust"
      className="cream-editorial-grid border-y border-[#D5C3A6] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-10 xl:px-20">
        {/* Header matching Img 5 */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-[#2A0E18]/75 pb-10">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-[#8C6932]">
              (06) Campus Guide ·{" "}
              <span className="font-devanagari text-xs tracking-normal">परिसरः</span>
            </div>
            <h2 className="mt-3 font-editorial text-5xl sm:text-6xl lg:text-[72px] font-medium leading-[0.98] tracking-[-0.025em] text-[#2A0E18]">
              Pickup, Safety
              <span className="block italic text-[#8A746E]">&amp; Good Manners.</span>
            </h2>
          </div>

          <p className="max-w-xs text-sm leading-relaxed text-[#5C5148] lg:pb-2">
            Small rules that keep a campus marketplace worthy of the campus. Read them once; they
            protect everyone.
          </p>
        </div>

        {/* Numbered accordion rows */}
        <div className="divide-y divide-[#D5C3A6] border-b border-[#D5C3A6]">
          {GUIDE_ROWS.map((row, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={row.num} className="py-2">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full flex-wrap items-center justify-between gap-4 py-6 text-left"
                >
                  <div className="flex items-baseline gap-4 sm:gap-7">
                    <span className="font-mono text-xs tracking-[0.12em] text-[#8C6932]">
                      {row.num}
                    </span>
                    <span className="flex flex-wrap items-baseline gap-3">
                      <span className="font-editorial text-3xl sm:text-[38px] font-medium leading-none text-[#2A0E18]">
                        {row.title}
                      </span>
                      <span className="font-devanagari text-sm sm:text-base text-[#466B68]">
                        {row.sanskrit}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="hidden md:flex items-center gap-2">
                      {row.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-[#551B2B] px-3 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#FAF5EC]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <span
                      className={`ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isOpen
                          ? "border-[#551B2B] bg-[#551B2B] text-[#FAF5EC]"
                          : "border-[#B28A4A]/60 text-[#551B2B] hover:border-[#551B2B]"
                      }`}
                    >
                      {isOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: "auto" }}
                      exit={{ height: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-1 gap-6 pb-8 pl-0 sm:pl-14 md:grid-cols-2 md:gap-12 border-t border-[#D5C3A6]/70 pt-6">
                        <div className="space-y-4">
                          {row.col1.map((p, i) => (
                            <p key={i} className="text-sm leading-relaxed text-[#4B413A]">
                              {p.lead && (
                                <strong className="font-semibold text-[#2A0E18]">
                                  {p.lead}{" "}
                                </strong>
                              )}
                              {p.text}
                            </p>
                          ))}
                        </div>
                        <div className="space-y-4">
                          {row.col2.map((p, i) => (
                            <p key={i} className="text-sm leading-relaxed text-[#4B413A]">
                              {p.lead && (
                                <strong className="font-semibold text-[#2A0E18]">
                                  {p.lead}{" "}
                                </strong>
                              )}
                              {p.text}
                            </p>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex items-center justify-between flex-wrap gap-3">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#665B53]">
            Read full guidelines anytime
          </span>
          <Link
            to="/safety"
            className="inline-flex items-center border-b border-[#551B2B] pb-0.5 font-mono text-[11px] uppercase tracking-[0.2em] text-[#551B2B] hover:text-maroon-deep"
          >
            Open Safety Page →
          </Link>
        </div>
      </div>
    </section>
  );
}
