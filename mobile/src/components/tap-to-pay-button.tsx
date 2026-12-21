import React from "react";
import { useReadyAdmin } from "@/mobile/src/store/admin-context";
import { tapToPaySupported } from "@/mobile/src/lib/tap-to-pay";

/**
 * "Imti kortele" for a staff-entered request that is not paid (ADR-0167). Renders nothing where Tap to Pay cannot run
 * (Android, Expo Go). The Terminal SDK is required lazily so Expo Go, which lacks the native module, still starts.
 */
export function TapToPayButton({ kind, id }: { kind: "booking" | "rental" | "ticket"; id: string }) {
  const { refresh } = useReadyAdmin();
  if (!tapToPaySupported) return null;

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { TapToPayFlow } = require("@/mobile/src/components/tap-to-pay-flow") as typeof import("@/mobile/src/components/tap-to-pay-flow");
  // The webhook marks the request paid a moment after the card is accepted; reload when it has had time to.
  return <TapToPayFlow kind={kind} id={id} onPaid={() => setTimeout(() => void refresh(), 3000)} />;
}
