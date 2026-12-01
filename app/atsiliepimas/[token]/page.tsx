import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingHeader } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { ReviewForm } from "@/components/review/review-form";
import { reviewTokenSchema } from "@/lib/review-schema";
import { REVIEW_SERVICE_LABEL, isReviewService } from "@/lib/review-text";
import { createPublicClient } from "@/lib/supabase/public";

// A private link: never indexed, never cached.
export const metadata: Metadata = { title: "Jūsų atsiliepimas", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!reviewTokenSchema.safeParse(token).success) notFound();

  const { data } = await createPublicClient().rpc("review_by_token", { p_token: token });
  const visit = data?.[0];
  if (!visit) notFound();

  const label = isReviewService(visit.service) ? REVIEW_SERVICE_LABEL[visit.service] : "Apsilankymas";
  return (
    <BookingPage>
      <div className="theme-reservation px-gutter pt-10 pb-16 md:pt-14 md:pb-24">
        <div className="max-w-2xl space-y-10">
          <BookingHeader
            crumb="Atsiliepimas"
            title={["Kaip", "sekėsi?"]}
            intro={`${visit.first_name ? `${visit.first_name}, ` : ""}ačiū, kad aplankėte Vanduo Marse (${label.toLowerCase()}, ${visit.reference}). Įvertinimas užtrunka pusę minutės.`}
          />
          <ReviewForm token={token} ratedBefore={visit.rated ? visit.rating : null} googleUrl={process.env.GOOGLE_REVIEW_URL?.trim() || null} />
        </div>
      </div>
    </BookingPage>
  );
}
