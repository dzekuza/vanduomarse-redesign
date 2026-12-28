import { NextResponse, type NextRequest } from "next/server";
import { parseReferralCode, REFERRAL_COOKIE, REFERRAL_DAYS } from "@/lib/referral";

/** A friend's invitation link (ADR-0213): remember the code on this device and open the reservation page. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = parseReferralCode((await params).code);
  const response = NextResponse.redirect(new URL("/rezervacija", request.url));
  if (code) {
    response.cookies.set(REFERRAL_COOKIE, code, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: REFERRAL_DAYS * 86_400 });
  }
  return response;
}
