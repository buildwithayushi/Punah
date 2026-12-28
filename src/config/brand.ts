/**
 * Single source of truth for the brand identity.
 * Never hardcode the brand name anywhere else in the codebase.
 */
export const BRAND = {
  name: "Punah",
  prefix: "Pun",
  suffix: "ah",
  tagline: "Used once. Useful again.",
  domain: "spotdeal.in",
  emailPlaceholder: "you@college.ac.in",
  heroSubtext:
    "Buy, sell and request second-hand things within IIT BHU.",
  trustDisclaimer:
    "Punah connects students and does not guarantee product quality or transaction safety; meet in public campus spots.",
  finalCtaTitle: "Used once. Useful again.",
  footerLine: "Punah: built by students, for students.",
} as const;
