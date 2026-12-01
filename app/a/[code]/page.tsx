import type { Metadata } from "next";
import { ReviewPage } from "@/components/review/review-page";

// The short link of the review SMS (ADR-0165): the same page as /atsiliepimas/<token>.
export const metadata: Metadata = { title: "Jūsų atsiliepimas", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReviewByCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ReviewPage reviewKey={code.toLowerCase()} />;
}
