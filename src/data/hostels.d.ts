export interface Hostel {
  id: "limbdi" | "gsmc" | "pc-ray" | "rajputana";
  name: string;
  type: "girls" | "boys";
}

export declare const HOSTELS: Hostel[];
export declare const HOSTEL_BY_ID: Record<Hostel["id"], Hostel>;
