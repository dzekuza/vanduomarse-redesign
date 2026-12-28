import { describe, expect, it } from "vitest";
import { segmentRiders, type SegmentData } from "./customer-segments";

const empty: SegmentData = { riders: [], riderCards: [], purchases: [], bookings: [], quadRentals: [], tourTickets: [], eventTickets: [], events: [] };

describe("segmentRiders", () => {
  it("splits bookings into pirtis and nameliai, leaving out cancelled and unlinked ones", () => {
    const s = segmentRiders({
      ...empty,
      bookings: [
        { riderId: "a", kind: "pirtis", status: "patvirtinta" },
        { riderId: "b", kind: "namelis", status: "ivykdyta" },
        { riderId: "c", kind: "kemperis", status: "laukia" },
        { riderId: "d", kind: "pirtis", status: "atsaukta" },
        { riderId: undefined, kind: "pirtis", status: "laukia" },
      ],
    });
    expect([...s.pirtis]).toEqual(["a"]);
    expect([...s.nameliai]).toEqual(["b", "c"]);
  });

  it("files event tickets by the event's category", () => {
    const s = segmentRiders({
      ...empty,
      events: [
        { id: "sauna", category: "pirtis" },
        { id: "training", category: "akademija" },
        { id: "party", category: "vakarai" },
      ],
      eventTickets: [
        { riderId: "a", eventId: "sauna", status: "patvirtinta" },
        { riderId: "b", eventId: "training", status: "patvirtinta" },
        { riderId: "c", eventId: "party", status: "patvirtinta" },
      ],
    });
    expect([...s.pirtis]).toEqual(["a"]);
    expect([...s.wake]).toEqual(["b"]);
  });

  it("counts a plan, a bracelet or a purchase as wake", () => {
    const s = segmentRiders({
      ...empty,
      riders: [{ id: "a", planId: "p1" }, { id: "x", planId: null }],
      riderCards: [{ riderId: "b" }],
      purchases: [{ riderId: "c" }],
    });
    expect([...s.wake].toSorted()).toEqual(["a", "b", "c"]);
  });
});
