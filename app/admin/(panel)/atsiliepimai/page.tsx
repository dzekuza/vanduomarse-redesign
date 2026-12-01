import type { Metadata } from "next";
import { ReviewsView } from "@/components/admin/reviews/reviews-view";
import { requirePermission } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Atsiliepimai" };

export default async function AdminReviewsPage() {
  await requirePermission("klientai");
  return <ReviewsView />;
}
