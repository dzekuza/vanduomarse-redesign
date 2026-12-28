"use server";

import { referralPath } from "@/lib/referral";
import { SITE_URL } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

/** The signed-in customer's invitation link, created on first request. Read through their own session. */
export async function loadMyReferralLink(): Promise<{ url: string } | { error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_referral_code");
  if (error) return { error: "Nepavyko sukurti nuorodos. Bandyk dar kartą." };
  if (!data) return { error: "Šiai paskyrai nuorodos sukurti negalime. Parašyk mums." };
  return { url: `${SITE_URL}${referralPath(data)}` };
}
