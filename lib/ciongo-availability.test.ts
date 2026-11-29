import { describe, expect, it } from "vitest";
import { ciongoFreeByDay, ciongoMonthIds, parseCiongoMonth } from "./ciongo-availability";

/** One day cell as Odoo renders it, with `free` quads in its only slot. */
function day(date: string, free: number): string {
  const resources = Array.from({ length: free }, (_, i) => `{&#34;id&#34;: ${i + 1}, &#34;name&#34;: &#34;Q${i + 1}&#34;, &#34;capacity&#34;: 1}`).join(", ");
  const slots = `[{&#34;available_resources&#34;: [${resources}], &#34;datetime&#34;: &#34;${date} 14:00:00&#34;, &#34;start_hour&#34;: &#34;14:00&#34;, &#34;url_parameters&#34;: &#34;a=1&amp;b=2&#34;}]`;
  return `<td class="text-center o_day"><div id="${date}" class="o_day_wrapper o_slot_button btn" data-available-slots="${slots}">${date.slice(8)}</div></td>`;
}

const month = (cells: string) => `<div id="slots_availabilities"><input type="hidden" name="max_resource_capacity" value="11"/><table>${cells}</table></div>`;

describe("CIONGO availability", () => {
  it("reads the bookable days and their free quads from Odoo's calendar", () => {
    const parsed = parseCiongoMonth(month(day("2026-12-01", 5) + day("2026-12-02", 1) + '<td><div class="o_day_wrapper">3</div></td>'));
    expect(parsed).toEqual({ maxCapacity: 11, days: { "2026-12-01": 5, "2026-12-02": 1 } });
  });

  it("skips a day whose slot data is broken instead of failing", () => {
    const broken = '<div id="2026-12-05" class="x" data-available-slots="[{oops">5</div>';
    expect(parseCiongoMonth(month(broken + day("2026-12-06", 2))).days).toEqual({ "2026-12-06": 2 });
  });

  it("counts free quads per day from the answers for each group size", () => {
    const answers: { asked: number; days: Record<string, number> }[] = [
      { asked: 1, days: { "2026-12-01": 1, "2026-12-26": 1, "2026-12-31": 1 } },
      { asked: 2, days: { "2026-12-01": 2, "2026-12-26": 2, "2026-12-31": 2 } },
      { asked: 3, days: { "2026-12-01": 3, "2026-12-31": 3 } },
      { asked: 11, days: { "2026-12-31": 11 } },
    ];
    // 01: offered up to 3 → 3 free; 26: up to 2; 24: never offered → booked out; 31: offered at the maximum → not limited.
    expect(ciongoFreeByDay(answers, 11, ["2026-12-01", "2026-12-24", "2026-12-26", "2026-12-31"])).toEqual({ "2026-12-01": 3, "2026-12-24": 0, "2026-12-26": 2 });
  });

  it("asks for every month the days span", () => {
    expect(ciongoMonthIds("2026-11-28", "2026-12-19")).toEqual([0, 1]);
    expect(ciongoMonthIds("2026-11-28", "2027-01-26")).toEqual([0, 1, 2]);
    expect(ciongoMonthIds("2026-12-01", "2026-12-20")).toEqual([0]);
  });
});
