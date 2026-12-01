import type { Metadata } from "next";
import { ReviewPage } from "@/components/review/review-page";

// A private link: never indexed, never cached.
export const metadata: Metadata = { title: "Jūsų atsiliepimas", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReviewByTokenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ReviewPage reviewKey={token} />;
}
