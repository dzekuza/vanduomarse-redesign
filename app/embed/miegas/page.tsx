import type { Metadata } from "next";
import { EmbedReservation } from "@/components/embed/embed-reservation";
import { EmbedTheme } from "@/components/embed/embed-theme";

export const metadata: Metadata = {
  title: "Miegas Marse - rezervacija",
};

export default async function EmbedMiegasPage({
  searchParams,
}: PageProps<"/embed/miegas">) {
  const params = await searchParams;
  return (
    <>
      <EmbedTheme params={params} />
      <EmbedReservation activity="nakvyne" />
    </>
  );
}
