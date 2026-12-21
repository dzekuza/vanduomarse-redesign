import { StripeTerminalProvider, useStripeTerminal } from "@stripe/stripe-terminal-react-native";
import React, { useCallback, useRef, useState } from "react";
import { Text } from "react-native";
import { startTapPaymentMobile, terminalSetupMobile } from "@/mobile/src/lib/admin-api";
import { tapToPaySimulated } from "@/mobile/src/lib/tap-to-pay";
import { Button } from "@/mobile/src/components/primitives";
import { useTodayStyles } from "@/mobile/src/components/today/use-today-styles";
import { formatEur } from "@/lib/admin/format";

/**
 * The part of Tap to Pay that talks to the Stripe Terminal SDK (ADR-0167). Imported only through `tap-to-pay-button.tsx`,
 * and only in a build that has the native module (never Expo Go).
 */

type Kind = "booking" | "rental" | "ticket";
type Setup = { secret: string; locationId: string };

let initialized = false;

function ChargeButton({ kind, id, getSetup, onPaid }: { kind: Kind; id: string; getSetup: () => Promise<Setup | null>; onPaid: () => void }) {
  const styles = useTodayStyles();
  const { initialize, easyConnect, connectedReader, retrievePaymentIntent, collectPaymentMethod, confirmPaymentIntent } = useStripeTerminal();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const fail = (text: string) => {
    setFailed(true);
    setMessage(text);
    setBusy(false);
  };

  const charge = useCallback(async () => {
    setBusy(true);
    setFailed(false);
    setMessage("Ruošiamas mokėjimas…");

    const setup = await getSetup();
    if (!setup) return fail("Mokėjimas kortele neįjungtas arba nėra ryšio.");

    if (!initialized) {
      const init = await initialize();
      if (init.error) return fail(`Nepavyko paleisti terminalo: ${init.error.message}`);
      initialized = true;
    }

    if (!connectedReader) {
      setMessage("Jungiamas „Tap to Pay“…");
      const connected = await easyConnect({
        discoveryMethod: "tapToPay",
        locationId: setup.locationId,
        simulated: tapToPaySimulated,
        merchantDisplayName: "Vanduo Marse",
      });
      if (connected.error) return fail(`Nepavyko prijungti „Tap to Pay“: ${connected.error.message}`);
    }

    const started = await startTapPaymentMobile(kind, id);
    if ("error" in started) return fail(started.error.message);

    const retrieved = await retrievePaymentIntent(started.data.clientSecret);
    if (retrieved.error) return fail(`Nepavyko pradėti mokėjimo: ${retrieved.error.message}`);

    setMessage(`Priglauskite kortelę prie telefono: ${formatEur(started.data.amount)}`);
    const collected = await collectPaymentMethod({ paymentIntent: retrieved.paymentIntent });
    if (collected.error) return fail(`Kortelės nuskaityti nepavyko: ${collected.error.message}`);

    setMessage("Patvirtinamas mokėjimas…");
    const confirmed = await confirmPaymentIntent({ paymentIntent: collected.paymentIntent });
    if (confirmed.error) return fail(`Mokėjimas nepavyko: ${confirmed.error.message}`);

    setBusy(false);
    setMessage("Sumokėta kortele. Rezervacija bus pažymėta po kelių sekundžių.");
    onPaid();
  }, [kind, id, getSetup, initialize, easyConnect, connectedReader, retrievePaymentIntent, collectPaymentMethod, confirmPaymentIntent, onPaid]);

  return (
    <>
      <Button label="Imti kortele (Tap to Pay)" variant="primary" loading={busy} onPress={charge} />
      {message ? <Text style={failed ? styles.errorText : styles.entryCustomer}>{message}</Text> : null}
    </>
  );
}

export function TapToPayFlow({ kind, id, onPaid }: { kind: Kind; id: string; onPaid: () => void }) {
  // The first token comes with the Location the app needs before connecting; keep it for the SDK's first request.
  const pending = useRef<Setup | null>(null);

  const getSetup = useCallback(async (): Promise<Setup | null> => {
    const res = await terminalSetupMobile();
    if ("error" in res) return null;
    pending.current = res.data;
    return res.data;
  }, []);

  const tokenProvider = useCallback(async (): Promise<string> => {
    const held = pending.current;
    pending.current = null;
    if (held) return held.secret;
    const res = await terminalSetupMobile();
    if ("error" in res) throw new Error(res.error.message);
    return res.data.secret;
  }, []);

  return (
    <StripeTerminalProvider tokenProvider={tokenProvider} localeConfig={{ type: "cardLanguagePreferenceIfAvailable" }}>
      <ChargeButton kind={kind} id={id} getSetup={getSetup} onPaid={onPaid} />
    </StripeTerminalProvider>
  );
}
