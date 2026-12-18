import { describe, expect, it } from "vitest";
import { parseSavedSession, serializeSavedSession } from "./impersonation";

describe("saved owner session", () => {
  it("round-trips the two tokens", () => {
    expect(parseSavedSession(serializeSavedSession({ accessToken: "a.b.c", refreshToken: "r" }))).toEqual({ accessToken: "a.b.c", refreshToken: "r" });
  });

  it.each([undefined, "", "not json", "null", "{}", '{"a":"x"}', '{"a":1,"r":2}'])("refuses %s", (raw) => {
    expect(parseSavedSession(raw)).toBeNull();
  });
});
