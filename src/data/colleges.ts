export interface College {
  id: string;
  name: string;
  shortName: string;
  emailDomain: string;
  city: string;
}

export const COLLEGES: College[] = [
  {
    id: "iitbhu",
    name: "IIT (BHU), Varanasi",
    shortName: "IIT (BHU)",
    emailDomain: "itbhu.ac.in",
    city: "Varanasi",
  },
];

export const DEFAULT_COLLEGE_ID = "iitbhu";
