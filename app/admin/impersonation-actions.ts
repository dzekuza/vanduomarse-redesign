"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { done, fail, staffClient, type ActionResult } from "@/lib/admin/action-helpers";
import { IMPERSONATION_MAX_AGE_SECONDS, IMPERSONATOR_COOKIE, parseSavedSession, serializeSavedSession } from "@/lib/admin/impersonation";
import { createAdminClient, MissingServiceKeyError } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Owner-only "enter as": the owner's own session is parked in an httpOnly cookie and the browser is signed in as the
 * chosen staff member through a one-time link made with the service key (nothing is e-mailed). `stopImpersonation`
 * restores the owner, but only while the browser is still signed in as that person, and the parked session lasts one hour. Everything the owner then does is done as that person, with that person's page permissions (ADR-0193).
 */

const userId = z.uuid();

export async function startImpersonation(id: string): Promise<ActionResult> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  if (!userId.safeParse(id).success) return fail("Netinkamos reikšmės.", "invalid");
  if (id === ctx.userId) return fail("Savo paskyroje jau esate.", "invalid");
  const jar = await cookies();
  if (jar.get(IMPERSONATOR_COOKIE)) return fail("Jau peržiūrite kito naudotojo paskyrą. Pirmiausia grįžkite į savo.", "invalid");

  const { data: target } = await ctx.supabase.from("staff").select("email, active, staff_roles(is_owner)").eq("user_id", id).maybeSingle();
  if (!target) return fail("Tokio darbuotojo nėra.", "invalid");
  if (!target.active) return fail("Išjungtos paskyros atidaryti negalima.", "invalid");
  if (target.staff_roles?.is_owner) return fail("Kito savininko paskyros atidaryti negalima.", "forbidden");

  const { data: current } = await ctx.supabase.auth.getSession();
  if (!current.session) return fail("Prisijunkite iš naujo.", "unauthorized");

  let tokenHash: string | undefined;
  try {
    const { data, error } = await createAdminClient().auth.admin.generateLink({ type: "magiclink", email: target.email });
    if (error) return fail("Nepavyko atidaryti paskyros.", "auth");
    tokenHash = data.properties.hashed_token;
  } catch (e) {
    if (e instanceof MissingServiceKeyError) return fail("Trūksta SUPABASE_SERVICE_ROLE_KEY serverio aplinkoje.", "missing_key");
    throw e;
  }

  // Park the owner's session first; if signing in as the target fails it is dropped again.
  jar.set(IMPERSONATOR_COOKIE, serializeSavedSession({ accessToken: current.session.access_token, refreshToken: current.session.refresh_token, targetId: id }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: IMPERSONATION_MAX_AGE_SECONDS,
  });
  const { error } = await ctx.supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (error) {
    jar.delete(IMPERSONATOR_COOKIE);
    return fail("Nepavyko atidaryti paskyros.", "auth");
  }
  console.warn(`impersonation started: owner ${ctx.userId} as ${id}`);
  return done(null);
}

export async function stopImpersonation(): Promise<ActionResult> {
  const jar = await cookies();
  const saved = parseSavedSession(jar.get(IMPERSONATOR_COOKIE)?.value);
  jar.delete(IMPERSONATOR_COOKIE);
  const supabase = await createClient();
  if (!saved) return fail("Nėra ko atkurti. Prisijunkite iš naujo.", "unauthorized");
  // The parked session comes back only while this browser is still signed in as the person that was entered.
  const { data: now } = await supabase.auth.getUser();
  if (now.user?.id !== saved.targetId) {
    await supabase.auth.signOut();
    return fail("Sesija pasikeitė. Prisijunkite iš naujo.", "unauthorized");
  }
  const { error } = await supabase.auth.setSession({ access_token: saved.accessToken, refresh_token: saved.refreshToken });
  if (error) {
    await supabase.auth.signOut();
    return fail("Jūsų sesija nebegalioja. Prisijunkite iš naujo.", "unauthorized");
  }
  console.warn("impersonation ended");
  return done(null);
}
