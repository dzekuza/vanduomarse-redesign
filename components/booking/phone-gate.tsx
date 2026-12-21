"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { loadCurrentCustomer, signOutCustomer } from "@/app/actions/customer";
import { LoginForm } from "@/components/reservation/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { usePhoneVerification } from "@/hooks/use-phone-verification";
import type { Customer } from "@/lib/customer-types";

/** The signed-in account a gate let through, for `ContactFields` (absent: the visitor verified a phone instead). */
interface GateAccount {
  customer: Customer;
  /** Signs out, so the gate asks again (another phone or email). */
  signOut: () => void;
}

const GateAccountContext = createContext<GateAccount | null>(null);

export const useGateAccount = () => useContext(GateAccountContext);

/** Inside another site's iframe (the /embed widgets) the account cookie is blocked. */
const inFrame = () => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};
const noSubscribe = () => () => {};

/**
 * Nothing books until the visitor proves who they are, with the same form as the account login (ADR-0160):
 * a phone confirmed by SMS code (a signed token shared by the whole tab; `ContactFields` locks that number)
 * or an email / an already signed-in account (the request is then filed for that account, `viaAccount`).
 * Inside an iframe (the /embed widgets) only the phone is offered, since the account cookie is blocked there.
 */
export function PhoneGate({
  children,
  description,
}: {
  children: React.ReactNode;
  description?: string;
}) {
  const verification = usePhoneVerification();
  const accounts = !useSyncExternalStore(noSubscribe, inFrame, () => false);
  // undefined: still finding out whether someone is signed in; null: nobody.
  const [signedIn, setCustomer] = useState<Customer | null | undefined>(
    undefined,
  );
  const customer = accounts ? signedIn : null;

  useEffect(() => {
    if (!accounts) return;
    let live = true;
    const settle = (c: Customer | null) => {
      if (live) setCustomer((current) => (current === undefined ? c : current));
    };
    loadCurrentCustomer().then(settle, () => settle(null));
    return () => {
      live = false;
    };
  }, [accounts]);

  if (verification) return <>{children}</>;
  if (customer) {
    const signOut = () => {
      setCustomer(null);
      void signOutCustomer();
    };
    return (
      <GateAccountContext.Provider value={{ customer, signOut }}>
        {children}
      </GateAccountContext.Provider>
    );
  }
  if (customer === undefined)
    return <Skeleton className="h-48 w-full rounded-none" />;
  return (
    <section
      aria-labelledby="gate-title"
      className="space-y-4 border border-line p-4 sm:p-6"
    >
      <header className="space-y-1">
        <h3 id="gate-title" className="text-item font-bold">
          Patvirtink kontaktą
        </h3>
        <p className="text-sm text-copy">
          {accounts
            ? (description ??
              "Pirmiausia patvirtink telefono numerį arba el. paštą: atsiųsime vienkartinį kodą.")
            : "Pirmiausia patvirtink telefono numerį: atsiųsime 6 skaitmenų kodą SMS žinute."}
        </p>
      </header>
      <LoginForm
        channels={accounts ? ["phone", "email"] : ["phone"]}
        phoneAsToken
        showAccountNote={false}
        onCustomer={setCustomer}
      />
    </section>
  );
}
