import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import type { Ref } from "react";
import { BookingPanel } from "@/components/booking/booking-panel";
import { BookingPrice } from "@/components/booking/booking-price";
import { BookingSummaryLines } from "@/components/booking/booking-summary-lines";
import type { ServicePhoto } from "@/components/landing/content";
import { PriceWas } from "@/components/price-was";
import { ServiceBookingHelp } from "@/components/services/service-booking-help";
import { bookingHelpFor } from "@/lib/contacts";
import { formatEuro } from "@/lib/coupons";
import { ACTIVITY_TITLE, saleSaving, type ActivityId, type PlanLine } from "@/lib/reservation";
import { activityPhotos } from "./activity-photos";
import { PlanActions, type PlanContinueAction } from "./plan-actions";

export type { PlanContinueAction } from "./plan-actions";

interface PlanPanelProps {
  activity: ActivityId;
  /** The one booking (ADR-0147): its lines and total. */
  lines: PlanLine[];
  total: number;
  photos?: ServicePhoto[];
  inline?: boolean;
  ref?: Ref<HTMLElement>;
  /** Only once there is something to book; how to pay is chosen in the checkout. */
  continueAction?: PlanContinueAction;
  /** Shown instead of the summary while nothing is chosen yet. */
  emptyHint?: string;
  /** Extra classes for the page panel (not the inline one), e.g. its place in the /rezervacija grid. */
  className?: string;
}

/**
 * The booking summary, the same on a service page (under the form) and on /rezervacija (the right-hand panel, below the form on
 * phones): what is booked as lines, "Iš viso, su PVM", the sauna's cancellation terms, one "Rezervuoti" button and who to ask.
 */
export function PlanPanel({ activity, lines, total, photos = activityPhotos(activity), inline, ref, continueAction, emptyHint, className }: PlanPanelProps) {
  const quadSidebar = inline && activity === "keturraciai";
  const saving = saleSaving(lines);
  // Only the help contacts so far (a cabin before its dates): no extra rule above them, the help block draws its own.
  const bare = lines.length === 0 && !emptyHint && activity !== "pirtis" && !continueAction;

  const contents = (
    <>
      {lines.length > 0 ? (
        <>
          <BookingSummaryLines lines={lines.map((line) => ({
            id: line.id,
            title: line.title,
            detail: <>{line.detail}{line.schedule ? <span className="block">{line.schedule}</span> : null}</>,
            amount: line.regularPrice !== undefined ? <><PriceWas>{formatEuro(line.regularPrice)}</PriceWas>{formatEuro(line.price)}</> : formatEuro(line.price),
          }))} />
          <div className="border-t border-line pt-4">
            <BookingPrice amount={saving > 0 ? <><PriceWas>{formatEuro(total + saving)}</PriceWas>{formatEuro(total)}</> : formatEuro(total)} />
          </div>
        </>
      ) : emptyHint ? (
        <p className="text-xs text-copy">{emptyHint}</p>
      ) : null}
      {activity === "pirtis" ? (
        <p className="flex items-center gap-2 text-xs leading-relaxed text-copy">
          <ClockCounterClockwiseIcon size={16} aria-hidden className="shrink-0" />
          Nemokamas atšaukimas likus bent 24 val. iki pradžios.
        </p>
      ) : null}
      {continueAction ? <PlanActions continueAction={continueAction} /> : null}
      {quadSidebar ? null : <ServiceBookingHelp contact={bookingHelpFor(activity)} />}
    </>
  );

  if (inline) {
    return (
      <aside ref={ref} tabIndex={-1} aria-label="Rezervacija" className={`scroll-mt-32 ${quadSidebar || bare ? "" : "border-t border-line"}`}>
        <div className={`space-y-4 ${quadSidebar || bare ? "" : "pt-4"}`}>{contents}</div>
      </aside>
    );
  }

  return (
    <BookingPanel
      ref={ref}
      title="Rezervuoti"
      photos={photos}
      photoLabel={`${ACTIVITY_TITLE[activity]}: nuotraukos`}
      galleryKey={`${activity}:${photos.map(({ src }) => src).join("|")}`}
      showOnMobile
      className={className}
    >
      {contents}
    </BookingPanel>
  );
}
