/**
 * Single source of truth for the brand identity.
 * Never hardcode the brand name anywhere else in the codebase.
 */
export const BRAND = {
  name: "SpotDeal",
  prefix: "Spot",
  suffix: "Deal",
  tagline: "Built by students, for students.",
  domain: "spotdeal.in",
  emailPlaceholder: "you@college.ac.in",
  heroSubtext:
    "SpotDeal is where your campus buys, sells and asks for second-hand stuff, with live availability.",
  trustDisclaimer:
    "Students arrange deals themselves. SpotDeal doesn't guarantee quality or payments.",
  finalCtaTitle: "Your campus. Spot the deal.",
  footerLine: "SpotDeal: built by students, for students.",
} as const;
