export const DEVELOPER = {
  name: "Ayushi Tiwari",
  initials: "AT",
  role: "B.Tech student at IIT (BHU), Varanasi, full-stack developer",
  github: "https://github.com/buildwithayushi",
  repo: "https://github.com/buildwithayushi/SpotDeal",
  linkedin: "https://www.linkedin.com/in/ayushitiwari359",
  instagram: "https://www.instagram.com/slayushii_359/",
  maskedEmail: "aayushi…@gmail.com",
} as const;

/**
 * Assembles the contact email at click time in JS so the full address
 * is not stored as plain text inside rendered HTML or mailto links.
 */
export function buildContactEmail(): string {
  const parts = ["aayushitiwari", "0503", "@", "gmail", ".", "com"];
  return parts.join("");
}
