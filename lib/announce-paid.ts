import "server-only";
import { notifyPaymentReceived } from "@/lib/notify";
import { loadPaidRequests } from "@/lib/payment-notice";
import { createAdminClient } from "@/lib/supabase/admin";

interface PaidPayment {
  payment_id: string;
  phone: string;
  /** The cash part; a gift coupon's part is added for the messages. */
  amount: number;
  refs: string[];
  needs_review: boolean;
  confirmed: boolean;
}

/** Tells the customer and staff, once, that a reservation is paid: by card (the webhook) or wholly by a gift coupon. */
export async function announcePayment(paid: PaidPayment): Promise<void> {
  // The database returns the phone only. The email comes from the paying account's confirmed address
  // (payment_notify_email reads auth.users), never from the request rows, whose email the form sent.
  // A failed lookup only drops the customer email: notifications must never fail the webhook.
  const { data: email, error } = await createAdminClient().rpc("payment_notify_email", { p_payment_id: paid.payment_id });
  if (error) console.error("Payment notice: payment_notify_email failed, customer email skipped", paid.payment_id);
  // Loaded for every payment: staff need who booked and what, also when the payment needs a look. The customer
  // messages only use the list when `confirmed`.
  const requests = await loadPaidRequests(paid.payment_id);
  const total = paid.amount + (requests[0]?.couponEur ?? 0);
  await notifyPaymentReceived({ phone: paid.phone, email: email ?? null }, paid.refs, total, paid.needs_review, requests, paid.confirmed);
}
