export type RequestStatus = "open" | "done";

export type HairRequest = {
  id: string;
  residentName: string;
  services: string[];
  hall: string;
  /** Monday of the requested week (YYYY-MM-DD), or null for "any week". */
  weekStart: string | null;
  /** Repeat every N weeks, or null for a one-time request. */
  repeatWeeks: number | null;
  notes: string;
  status: RequestStatus;
  /** For a repeat: the finished request this one was made from. */
  createdFrom: string | null;
  /** ISO timestamps */
  createdAt: string;
  completedAt: string | null;
  /** Initials of the stylist who marked it done. */
  completedBy: string | null;
};

export type NewHairRequest = Pick<HairRequest, "residentName" | "services" | "hall" | "weekStart" | "repeatWeeks" | "notes">;

/** Given the request that was just finished, the next one to add (or null for none). */
export type FollowUp = (finished: HairRequest) => NewHairRequest | null;

export interface RequestStore {
  list(): Promise<HairRequest[]>;
  get(id: string): Promise<HairRequest | null>;
  create(input: NewHairRequest): Promise<HairRequest>;
  /**
   * Marks an open request done and, in the same step, adds its follow-up if
   * it repeats. Does nothing if the request is already done, so a double tap
   * can't add two follow-ups.
   */
  complete(id: string, completedBy: string, followUp: FollowUp): Promise<void>;
  /** Moves a done request back to waiting and removes the follow-up it made, if still waiting. */
  reopen(id: string): Promise<void>;
  stopRepeating(id: string): Promise<void>;
  /** Hides it from the site, keeping the row as a record of who deleted it and when. */
  remove(id: string, deletedBy: string): Promise<void>;
}
