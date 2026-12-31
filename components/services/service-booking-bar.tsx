"use client";

import { useEffect, useState } from "react";
import { FilterChip } from "@/components/events/filter-chip";
import { ChoiceStep } from "@/components/booking/choice-step";
import { scrollToBooking, useScheduleRequest } from "./schedule-request";

const CHIP = "w-full min-w-0 justify-center px-2 text-center font-bold";

/**
 * Phone and tablet only: a floating copy of the card's type choice, looking the same (owner), on screen from the first view. Each opens the
 * booking card on that type and scrolls to it; the bar hides while the card fills the upper half of the screen. It is hidden while the menu is open too (owner).
 */
export function ServiceBookingBar() {
  const { requestMode } = useScheduleRequest();
  const [atCard, setAtCard] = useState(false);

  useEffect(() => {
    const card = document.getElementById("rezervuoti");
    if (!card) return;
    // A card only peeking in at the bottom keeps the bar.
    const observer = new IntersectionObserver(([entry]) => setAtCard(entry.isIntersecting), { rootMargin: "0px 0px -50% 0px" });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  if (atCard) return null;

  const book = (mode: "session" | "private") => {
    requestMode(mode);
    scrollToBooking();
  };

  return (
    <div id="booking-bar" role="group" aria-label="Rezervuoti pirtį" className="theme-reservation fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 border border-line bg-foam p-3 shadow-float in-[body:has(#menu-panel)]:hidden lg:hidden">
      <ChoiceStep
        legend="Pasirink, ką norėtum rezervuoti"
        className="[&_legend]:w-full [&_legend]:justify-center"
        gridClassName="grid grid-cols-2 gap-2"
        items={[
          { key: "session", node: <FilterChip active onClick={() => book("session")} className={CHIP}>Pirties seansas</FilterChip> },
          { key: "private", node: <FilterChip active={false} onClick={() => book("private")} className={CHIP}>Privati pirtis</FilterChip> },
        ]}
      />
    </div>
  );
}
