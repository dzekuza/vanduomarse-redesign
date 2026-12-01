import { notFound } from "next/navigation";
import { BookingHeader } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { ReviewForm } from "@/components/review/review-form";
import { reviewKeySchema } from "@/lib/review-schema";
import { REVIEW_SERVICE_LABEL, isReviewService, visitWhen } from "@/lib/review-text";
import { createPublicClient } from "@/lib/supabase/public";

/** The review page for either link: `/atsiliepimas/<64-hex token>` or the SMS's `/a/<9-character code>` (ADR-0165). */
export async function ReviewPage({ reviewKey }: { reviewKey: string }) {
  if (!reviewKeySchema.safeParse(reviewKey).success) notFound();

  const { data } = await createPublicClient().rpc("review_by_token", { p_token: reviewKey });
  const visit = data?.[0];
  if (!visit) notFound();

  const label = visit.visit_title ?? (isReviewService(visit.service) ? REVIEW_SERVICE_LABEL[visit.service] : "Apsilankymas");
  const when = visitWhen(visit.starts_on, visit.visit_time);
  return (
    <BookingPage>
      <div className="theme-reservation px-gutter pt-10 pb-16 md:pt-14 md:pb-24">
        <div className="max-w-2xl space-y-10">
          <BookingHeader
            crumb="Atsiliepimas"
            title={["Kaip", "sekėsi?"]}
            intro={`${visit.first_name ? `${visit.first_name}, ` : ""}ačiū, kad aplankėte Vanduo Marse (${label}${when ? `, ${when}` : ""}). Įvertinimas užtrunka pusę minutės.`}
          />
          <ReviewForm token={reviewKey} ratedBefore={visit.rated ? visit.rating : null} googleUrl={process.env.GOOGLE_REVIEW_URL?.trim() || null} />
        </div>
      </div>
    </BookingPage>
  );
}
