export interface College {
  id: string;
  name: string;
  shortName: string;
  emailDomain: string;
  city: string;
}

/**
 * The single college SpotDeal serves. `id` matches the row in public.colleges
 * (uuid ...0001) so it can be used directly as a foreign key value.
 */
export const COLLEGES: College[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    name: "IIT (BHU), Varanasi",
    shortName: "IIT (BHU)",
    emailDomain: "itbhu.ac.in",
    city: "Varanasi",
  },
];

export const DEFAULT_COLLEGE_ID = COLLEGES[0].id;

/** Only this email domain is allowed to sign in (the DB trigger enforces it). */
export const COLLEGE_EMAIL_DOMAIN = COLLEGES[0].emailDomain;
