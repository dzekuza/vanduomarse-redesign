import { describe, expect, it } from "vitest";
import { describeDelta, formatPosition, pathOf } from "./format";

describe("describeDelta", () => {
  it("is good when a normal metric rises", () => {
    expect(describeDelta({ current: 120, previous: 100 })).toMatchObject({ percent: 20, tone: "good", label: "+20 %" });
  });

  it("is bad when a normal metric falls", () => {
    expect(describeDelta({ current: 50, previous: 100 })).toMatchObject({ percent: -50, tone: "bad", label: "-50 %" });
  });

  it("treats a falling search position as good", () => {
    expect(describeDelta({ current: 8, previous: 10 }, true)).toMatchObject({ percent: -20, tone: "good" });
    expect(describeDelta({ current: 12, previous: 10 }, true).tone).toBe("bad");
  });

  it("does not call a missing search position an improvement", () => {
    expect(describeDelta({ current: 0, previous: 10 }, true)).toMatchObject({ percent: null, tone: "flat" });
    expect(formatPosition(0)).toBe("Nėra duomenų");
  });

  it("has nothing to compare with when the previous window is empty", () => {
    expect(describeDelta({ current: 5, previous: 0 })).toMatchObject({ percent: null, tone: "flat" });
  });
});

describe("pathOf", () => {
  it("keeps the path and query of a full address", () => {
    expect(pathOf("https://www.vanduomarse.lt/pirtis?x=1")).toBe("/pirtis?x=1");
    expect(pathOf("https://www.vanduomarse.lt")).toBe("/");
  });

  it("leaves a plain path alone", () => {
    expect(pathOf("/renginiai")).toBe("/renginiai");
  });
});
