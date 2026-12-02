import type { Metadata } from "next";
import { EmbedReservation } from "@/components/embed/embed-reservation";
import { EmbedTheme } from "@/components/embed/embed-theme";

export const metadata: Metadata = {
  title: "CIONGO keturračių nuoma",
};

export default async function EmbedQuadsPage({
  searchParams,
}: PageProps<"/embed/keturraciai">) {
  const params = await searchParams;
  return (
    <>
      <EmbedTheme params={params} />
      <EmbedReservation activity="keturraciai" />
    </>
  );
}
