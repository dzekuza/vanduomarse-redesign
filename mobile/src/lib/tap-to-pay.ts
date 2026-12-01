import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";
import type { BookingSource } from "@/lib/admin/types";

/**
 * Tap to Pay on iPhone needs the native Stripe Terminal module, so it only exists in a development or store build
 * (`expo prebuild` / EAS), never in Expo Go. Everything that imports the SDK stays behind this check.
 */
export const tapToPaySupported = Platform.OS === "ios" && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

/** Test mode with Stripe's simulated reader (no Apple entitlement, no real card): EXPO_PUBLIC_TAP_TO_PAY_SIMULATED=1. */
export const tapToPaySimulated = process.env.EXPO_PUBLIC_TAP_TO_PAY_SIMULATED === "1";

/** Only staff-entered, unpaid, not cancelled requests can be charged; a website request is paid by the customer. */
export function canChargeByCard(request: { source?: BookingSource; status: string; paidAt?: string; payment?: { status: string } }): boolean {
  if (!tapToPaySupported) return false;
  if (request.source === undefined || request.source === "svetaine") return false;
  if (request.status === "atsaukta") return false;
  if (request.paidAt) return false;
  return request.payment?.status !== "apmoketa" && request.payment?.status !== "grazinta";
}
