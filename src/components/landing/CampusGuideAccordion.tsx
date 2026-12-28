import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";

const FAQS = [
  {
    q: "Why can only @iitbhu.ac.in & @itbhu.ac.in emails sign in?",
    a: "PUNAH replaces open WhatsApp groups with a quiet, high-trust campus ecosystem. Blocking personal Gmail, Yahoo, and Outlook accounts keeps listings relevant solely to IIT (BHU) students and dramatically reduces spam or prank inquiries.",
  },
  {
    q: "How do reservation holds and fair limits actually work?",
    a: "Short on cash right now? Reserve an item to lock it for 24 hours while the seller reviews; once accepted, the hold extends to 48 hours. Each student can hold at most 3 active items, 3 reservations per item, 3 per seller, and 3 per day (IST). Expired holds unlock automatically.",
  },
  {
    q: "Are hostel room numbers or private details visible publicly?",
    a: "Never publicly on the listing card. Listings display the hostel/area and public pickup landmark such as Limbdi Corner (LC), Hyderabad Gate, LTC, or VT Lawns so you always meet in daylight at shared campus spots.",
  },
  {
    q: "Why aren’t there separate 1st, 2nd, 3rd, and 4th year feeds?",
    a: "That fragmentation is the exact reason good hostel essentials get lost on WhatsApp! A graduating final-year senior passing on an induction cooktop should reach an incoming fresher instantly in one unified campus feed on /browse.",
  },
  {
    q: "Is PUNAH an official IIT (BHU) website?",
    a: "No — PUNAH is a student-built community marketplace crafted for IIT (BHU), Varanasi. Payment happens directly between students during in-person inspection at public campus hubs with ₹0 platform commission. You can also post open needs on /requests with keyword-based matching.",
  },
];

/**
 * Exact punah-ref FaqAccordion component (with accurate SpotDeal backend rules).
 * Carries id="trust" to match HeroNavbar's "Campus guide" anchor link.
 */
export function CampusGuideAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="trust" className="sandstone-surface py-16 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-brass-dark">
            Straight Answers • <span className="font-devanagari text-xs">प्रश्नाः</span>
          </div>
          <h2 className="mt-2 font-editorial text-4xl sm:text-5xl font-semibold text-maroon-deep">
            Before You Reserve.
          </h2>
        </div>

        <div className="mt-10 divide-y divide-sandstone-light border-y border-sandstone-light">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className="py-1">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="font-editorial text-2xl sm:text-[26px] font-semibold leading-snug text-maroon-deep">
                    {item.q}
                  </span>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isOpen
                        ? "border-maroon bg-maroon text-ivory"
                        : "border-sandstone text-charcoal-soft hover:border-maroon"
                    }`}
                  >
                    {isOpen ? (
                      <Minus className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pb-6 pr-12 text-sm leading-relaxed text-charcoal-soft">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
