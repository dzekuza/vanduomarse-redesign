"use client";

import { useEffect, useState } from "react";
import { Cta } from "@/components/cta";
import { scrollToBooking, useScheduleRequest } from "./schedule-request";

/**
 * Phone and tablet only: a floating bar with one button per sauna type, on screen from the first view. Each opens the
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
    <div role="group" aria-label="Rezervuoti pirtį" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 grid grid-cols-2 gap-2 border border-line bg-white p-2 shadow-float in-[body:has(#menu-panel)]:hidden lg:hidden">
      <Cta tone="coral" small className="w-full justify-center px-2 text-center [&_svg]:hidden" onClick={() => book("session")}>Pirties seansas</Cta>
      <Cta tone="dark" small className="w-full justify-center px-2 text-center [&_svg]:hidden" onClick={() => book("private")}>Privati pirtis</Cta>
    </div>
  );
}
