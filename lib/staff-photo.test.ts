import { describe, expect, it } from "vitest";
import { withPhotoUrl } from "./staff-photo";

describe("withPhotoUrl", () => {
  it("adds the public URL of a stored photo", () => {
    expect(withPhotoUrl({ photoPath: "a1.webp" }, "https://x.supabase.co").photoUrl).toBe("https://x.supabase.co/storage/v1/object/public/staff-photos/a1.webp");
  });

  it("leaves a record without a photo as it is", () => {
    const record: { photoPath?: string } = {};
    expect(withPhotoUrl(record, "https://x.supabase.co")).toBe(record);
  });
});
