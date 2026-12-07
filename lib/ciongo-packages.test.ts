import { describe, expect, it } from "vitest";
import { CIONGO_PACKAGES, ciongoDefaultQuads, ciongoDefaultRuns, ciongoEstimate, ciongoFromPrice, ciongoOptionalItems, ciongoPackage, ciongoPackagesByPrice, ciongoPeopleRange, ciongoQuadRange, ciongoSaunaPeopleRange, type CiongoPriceSources } from "./ciongo-packages";
import type { SaunaRates } from "./sauna";

const rates = (weekday: number, weekend: number): SaunaRates => ({
  weekdayPrices: { 3: weekday }, weekendPrices: { 3: weekend }, includedGuests: 10, extraGuestFee: 15, turnaroundHours: 1, maxParty: 20, minHours: 2, maxHours: 12, openHour: 10, closeHour: 22,
} as SaunaRates);
const sources: CiongoPriceSources = { saunas: { suomiska: rates(210, 270), malkine: rates(270, 350) } };
const pkg = (id: string) => ciongoPackage(id)!;

describe("CIONGO packages", () => {
  it("has seven packages: four from the offer sheet, Mergvakaris, Draugų savaitgalis and Individualus paketas", () => {
    expect(CIONGO_PACKAGES).toHaveLength(7);
  });

  it("lists the packages from the cheapest to the dearest \"nuo\" price, with Individualus paketas first", () => {
    const listed = ciongoPackagesByPrice(sources);
    const from = listed.filter(({ custom }) => !custom).map((pkg) => ciongoFromPrice(pkg, sources).min);
    expect(from).toEqual(from.toSorted((a, b) => a - b));
    expect(listed[0].id).toBe("sudek-pats");
    expect(listed[1].id).toBe("svesk-su-veiksmu");
  });

  it("lets Komandos vakaras take up to 250 guests while 5-15 quads ride", () => {
    const vakaras = pkg("komandos-vakaras");
    const route = { minUnits: 5, maxUnits: 15 };
    expect(ciongoPeopleRange(route, vakaras)).toEqual({ min: 5, max: 250 });
    expect(ciongoQuadRange(100, route, vakaras)).toEqual({ min: 5, max: 15 });
    const estimate = ciongoEstimate(vakaras, { people: 100, quads: 10, sauna: "suomiska", overnight: false, day: "2026-12-01" }, sources);
    expect(estimate.lines.find(({ id }) => id === "keturraciai")?.detail).toBe("10 keturr. × 72 € · iki 20 asm. iš 100");
    // The sauna holds 20: a bigger group shares it, so the extra-guest fee stops at 20.
    expect(estimate.lines.find(({ id }) => id === "pirtis")?.amount).toEqual({ min: 210 + 150, max: 210 + 150 });
  });

  it("prices the sauna for those who go in, not the whole group that rides", () => {
    expect(ciongoSaunaPeopleRange(20, sources.saunas.suomiska)).toEqual({ min: 1, max: 20 });
    expect(ciongoSaunaPeopleRange(30, sources.saunas.suomiska)).toEqual({ min: 1, max: 20 });
    const choice = { people: 20, quads: 10, sauna: "suomiska" as const, overnight: false, day: "2026-12-01" };
    const all = ciongoEstimate(pkg("adrenalinas-ir-pirtis"), choice, sources).lines.find(({ id }) => id === "pirtis");
    const some = ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { ...choice, saunaPeople: 16 }, sources).lines.find(({ id }) => id === "pirtis");
    expect(all?.amount).toEqual({ min: 210 + 10 * 15, max: 210 + 10 * 15 });
    expect(some?.amount).toEqual({ min: 210 + 6 * 15, max: 210 + 6 * 15 });
    expect(some?.detail).toMatch(/^16 asm\./);
  });

  it("prices the cabins for those who stay the night", () => {
    const choice = { people: 20, sauna: "suomiska" as const, overnight: true, day: "2026-12-01", extras: [] };
    const line = (overnightPeople?: number) => ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { ...choice, overnightPeople }, sources).lines.find(({ id }) => id === "nakvyne");
    expect(line()?.amount).toEqual({ min: 50 * 20, max: 60 * 20 });
    expect(line(12)?.amount).toEqual({ min: 50 * 12, max: 60 * 12 });
    expect(line(12)?.detail).toMatch(/^12 asm\./);
    expect(line(40)?.amount).toEqual({ min: 50 * 20, max: 60 * 20 });
  });

  it("prices extra quad runs for a big event", () => {
    const vakaras = pkg("komandos-vakaras");
    const route = { minUnits: 5, maxUnits: 15 };
    expect(ciongoDefaultRuns(20, route)).toBe(1);
    expect(ciongoDefaultRuns(60, route)).toBe(2);
    expect(ciongoDefaultRuns(250, route)).toBe(3);
    const line = ciongoEstimate(vakaras, { people: 60, quads: 15, runs: 2, sauna: "suomiska", overnight: false, day: "2026-12-01" }, sources).lines.find(({ id }) => id === "keturraciai");
    expect(line?.title).toBe("CIONGO keturračiai · 2 reisai");
    expect(line?.detail).toBe("2 × 15 keturr. × 72 € · 60 asm.");
    expect(line?.amount).toEqual({ min: 2 * 15 * 72, max: 2 * 15 * 72 });
    // Packages without guests beyond the riders ignore runs.
    const single = ciongoEstimate(pkg("svesk-su-veiksmu"), { people: 10, runs: 3, sauna: "suomiska", overnight: false, day: "2026-12-01" }, sources).lines.find(({ id }) => id === "keturraciai");
    expect(single?.amount).toEqual({ min: 720, max: 720 });
  });

  it("prices Mergvakaris from the wood-fired sauna and Draugų savaitgalis at the weekend rate", () => {
    expect(pkg("mergvakaris").sauna).toBe("malkine");
    expect(ciongoFromPrice(pkg("mergvakaris"), sources).min - ciongoFromPrice(pkg("adrenalinas-ir-pirtis"), sources).min).toBe(270 + 200 - 210);
    const weekend = ciongoEstimate(pkg("draugu-savaitgalis"), { people: 10, sauna: "suomiska", overnight: false, day: null }, sources);
    expect(weekend.lines.find(({ id }) => id === "pirtis")?.amount).toEqual({ min: 270, max: 270 });
  });

  it("quotes Komandos vakaras for 20 people, with at most 15 quads", () => {
    const vakaras = pkg("komandos-vakaras");
    const estimate = ciongoEstimate(vakaras, { people: 20, sauna: "suomiska", overnight: false, day: "2026-12-01" }, sources);
    expect(estimate.lines.find(({ id }) => id === "keturraciai")?.detail).toBe("15 keturr. × 72 € · 20 asm.");
  });

  it("prices Draugų savaitgalis with two nights in the cabins", () => {
    const estimate = ciongoEstimate(pkg("draugu-savaitgalis"), { people: 10, sauna: "suomiska", overnight: false, day: "2026-12-05" }, sources);
    const night = estimate.lines.find(({ id }) => id === "nakvyne");
    expect(night?.amount).toEqual({ min: 1000, max: 1200 });
    expect(night?.title).toBe("Nakvynė nameliuose · 2 naktys");
  });

  it("starts Individualus paketas with the quads only and adds what the visitor picks", () => {
    const sudek = pkg("sudek-pats");
    expect(ciongoOptionalItems(sudek).map(({ key }) => key)).toEqual(["pirtis", "vakariene"]);
    const choice = { people: 10, sauna: "suomiska" as const, overnight: false, day: "2026-12-01" };
    expect(ciongoEstimate(sudek, choice, sources).lines.map(({ id }) => id)).toEqual(["keturraciai"]);
    const withAll = ciongoEstimate(sudek, { ...choice, overnight: true, extras: ["pirtis", "vakariene"] }, sources);
    expect(withAll.lines.map(({ id }) => id)).toEqual(["keturraciai", "pirtis", "vakariene", "nakvyne"]);
    expect(withAll.total).toEqual({ min: 720 + 210 + 350 + 500, max: 720 + 210 + 500 + 600 });
  });

  it("prices Adrenalinas ir pirtis like the sheet: 1530 € weekday, 1590 € weekend, Finnish sauna", () => {
    const base = { people: 10, sauna: "suomiska" as const, overnight: false };
    expect(ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { ...base, day: "2026-12-01" }, sources).total).toEqual({ min: 1530, max: 1530 });
    expect(ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { ...base, day: "2026-12-05" }, sources).total).toEqual({ min: 1590, max: 1590 });
    expect(ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { ...base, day: null }, sources).total).toEqual({ min: 1530, max: 1590 });
  });

  it("prices the wood-fired sauna at its own 3-hour rate, with the master on a separate line", () => {
    const line = (day: string) => ciongoEstimate(pkg("komandos-diena"), { people: 10, sauna: "malkine", overnight: false, day }, sources).lines.find(({ id }) => id === "pirtis");
    expect(line("2026-12-01")?.amount).toEqual({ min: 270, max: 270 });
    expect(line("2026-12-06")?.amount).toEqual({ min: 350, max: 350 });
  });

  it("adds optional cabins only when chosen", () => {
    const base = { people: 10, sauna: "suomiska" as const, day: "2026-12-02" };
    expect(ciongoEstimate(pkg("svesk-su-veiksmu"), { ...base, overnight: false }, sources).total).toEqual({ min: 1280, max: 1430 });
    expect(ciongoEstimate(pkg("svesk-su-veiksmu"), { ...base, overnight: true }, sources).total).toEqual({ min: 1780, max: 2030 });
  });

  it("scales by group: below 10 quads cost 80 €, extra sauna guests pay the sauna's fee", () => {
    const small = ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { people: 6, sauna: "suomiska", overnight: false, day: "2026-12-01" }, sources);
    expect(small.lines.find(({ id }) => id === "keturraciai")?.amount).toEqual({ min: 480, max: 480 });
    const large = ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { people: 12, sauna: "suomiska", overnight: false, day: "2026-12-01" }, sources);
    expect(large.lines.find(({ id }) => id === "pirtis")?.amount).toEqual({ min: 240, max: 240 });
  });

  it("takes up to 30 people, two on a quad, and prices the quads, not the riders", () => {
    const route = { minUnits: 5, maxUnits: 15 };
    expect(ciongoPeopleRange(route)).toEqual({ min: 5, max: 30 });
    expect(ciongoQuadRange(5, route)).toEqual({ min: 5, max: 5 });
    expect(ciongoQuadRange(12, route)).toEqual({ min: 6, max: 12 });
    expect(ciongoQuadRange(30, route)).toEqual({ min: 15, max: 15 });
    const line = ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { people: 16, quads: 8, sauna: "suomiska", overnight: false, day: "2026-12-01" }, sources).lines.find(({ id }) => id === "keturraciai");
    expect(line?.detail).toBe("8 keturr. × 80 € · 16 asm.");
    expect(line?.amount).toEqual({ min: 640, max: 640 });
  });

  it("lets the first package add cabins as an option", () => {
    const choice = { people: 10, sauna: "suomiska" as const, day: "2026-12-01" };
    expect(ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { ...choice, overnight: false }, sources).lines.some(({ id }) => id === "nakvyne")).toBe(false);
    expect(ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { ...choice, overnight: true }, sources).lines.find(({ id }) => id === "nakvyne")?.amount).toEqual({ min: 500, max: 600 });
  });

  it("shows a 'from' price for the smallest group of 5", () => {
    expect(ciongoFromPrice(pkg("adrenalinas-ir-pirtis"), sources).min).toBe(1210);
  });

  it("drops the food when switched off and prices an added space with its minimum bill", () => {
    const base = { people: 10, sauna: "suomiska" as const, overnight: false, day: "2026-12-01" };
    const ids = (choice: object) => ciongoEstimate(pkg("svesk-su-veiksmu"), { ...base, ...choice }, sources).lines.map(({ id }) => id);
    expect(ids({ noFood: true })).toEqual(["keturraciai", "pirtis"]);
    expect(ids({ venue: "kupolas-svente" })).toContain("erdve");
    const terrace = ciongoEstimate(pkg("svesk-su-veiksmu"), { ...base, noFood: true, venue: "terasa" }, sources);
    expect(terrace.lines.find(({ id }) => id === "erdve-min")?.amount).toEqual({ min: 600, max: 600 });
    expect(ciongoEstimate(pkg("komandos-diena"), { ...base, venue: "corona" }, sources).lines.map(({ id }) => id)).not.toContain("erdve");
  });

  it("prices the sauna for the full day from its full-day rate", () => {
    const full = { saunas: { suomiska: { ...rates(210, 270), weekdayPrices: { 3: 210, 12: 520 }, weekendPrices: { 3: 270, 12: 600 } } } };
    const line = ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { people: 10, sauna: "suomiska", saunaHours: 12, overnight: false, day: "2026-12-01" }, full).lines.find(({ id }) => id === "pirtis");
    expect(line?.amount).toEqual({ min: 520, max: 520 });
    expect(line?.title).toBe("Panoraminė elektrinė pirtis · visa diena");
  });

  it("starts with two riders on each quad", () => {
    const route = { minUnits: 5, maxUnits: 15 };
    expect([5, 10, 11, 30].map((people) => ciongoDefaultQuads(people, route))).toEqual([5, 5, 6, 15]);
    expect(ciongoDefaultQuads(100, route, pkg("komandos-vakaras"))).toBe(15);
  });

  it("leaves the quads out when they are switched off", () => {
    const estimate = ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { people: 10, noQuads: true, sauna: "suomiska", overnight: false, day: "2026-12-01" }, sources);
    expect(estimate.lines.map(({ id }) => id)).not.toContain("keturraciai");
    expect(estimate.total.min).toBe(1530 - 720);
    const dry = ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { people: 10, noSauna: true, master: true, sauna: "malkine", overnight: false, day: "2026-12-01" }, sources);
    expect(dry.lines.map(({ id }) => id).filter((id) => id.startsWith("pirt"))).toEqual([]);
  });

  it("adds a flat 200 € sauna master: always for the wood-fired sauna, by choice for the panoramic one", () => {
    const base = { people: 10, overnight: false, day: "2026-12-01" };
    const master = (sauna: "suomiska" | "malkine", wanted?: boolean) =>
      ciongoEstimate(pkg("adrenalinas-ir-pirtis"), { ...base, sauna, master: wanted }, sources).lines.find(({ id }) => id === "pirtininkas")?.amount.min;
    expect(master("malkine")).toBe(200);
    expect(master("suomiska")).toBeUndefined();
    expect(master("suomiska", true)).toBe(200);
  });
});
