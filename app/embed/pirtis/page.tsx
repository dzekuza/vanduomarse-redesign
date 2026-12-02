import type { Metadata } from "next";
import { EmbedReservation } from "@/components/embed/embed-reservation";
import { EmbedTheme } from "@/components/embed/embed-theme";

export const metadata: Metadata = {
  title: "Pirtis Marse - rezervacija",
};

/** Same `?skirtukas=renginiai` and `?pirtis=<id>` switches as before; the form is the one on /pirtis. */
export default async function EmbedPirtisPage({
  searchParams,
}: PageProps<"/embed/pirtis">) {
  const params = await searchParams;
  return (
    <>
      <EmbedTheme params={params} />
      <EmbedReservation
        activity="pirtis"
        initialSaunaMode={
          params.skirtukas === "renginiai" ? "session" : undefined
        }
        initialSaunaVenue={
          typeof params.pirtis === "string" ? params.pirtis : undefined
        }
      />
    </>
  );
}
