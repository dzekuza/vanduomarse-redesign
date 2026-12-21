"use client";

import { useMemo, useState } from "react";
import { useAdmin } from "../admin-store";
import {
  CustomersTable,
  type CustomerRow,
  type PendingBuyerRow,
} from "./customers-table";
import { PassSheet } from "./pass-sheet";
import { RedeemPassDialog } from "./redeem-pass-dialog";
import { RebindBracelet } from "./rebind-bracelet";
import type { PlanPass, Purchase, Rider } from "@/lib/admin/types";
import { Input } from "@/components/ui/input";

/** Lithuanian plural: 1 klientas, 2-9 klientai, 10-20 klientų, 21 klientas, 22-29 klientai. */
function customerWord(n: number) {
  const last = n % 10;
  if (n % 100 >= 10 && n % 100 <= 20) return "klientų";
  return last === 1 ? "klientas" : last === 0 ? "klientų" : "klientai";
}

/** Wake customers: everyone with a current plan, a till purchase or a lesson sign-up, tagged Pardavimas / Abonementas / Pamoka. */
export function CustomersTab() {
  const {
    riders,
    purchases,
    ridePlans,
    riderCards,
    eventTickets,
    events,
    planPasses,
  } = useAdmin();
  const [redeeming, setRedeeming] = useState<PlanPass | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [rebinding, setRebinding] = useState<Rider | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const rows = useMemo<CustomerRow[]>(() => {
    const byRider = new Map<string, Purchase[]>();
    for (const p of purchases)
      byRider.set(p.riderId, [...(byRider.get(p.riderId) ?? []), p]);
    const lessonIds = new Set(
      events.filter((e) => e.category === "akademija").map((e) => e.id),
    );
    const lessonRiders = new Set(
      eventTickets
        .filter(
          (t) =>
            t.riderId && lessonIds.has(t.eventId) && t.status !== "atsaukta",
        )
        .map((t) => t.riderId!),
    );
    const subscriptionPlanIds = new Set(
      ridePlans.filter((p) => p.category === "Abonementai").map((p) => p.id),
    );

    return riders
      .flatMap((rider) => {
        const bought = byRider.get(rider.id) ?? [];
        const hasLesson = lessonRiders.has(rider.id);
        if (bought.length === 0 && !rider.planId && !hasLesson) return [];
        return [
          {
            rider,
            purchases: bought,
            spent: bought.reduce((sum, p) => sum + (p.price ?? 0), 0),
            lastSoldAt: bought.reduce<string | null>(
              (last, p) => (!last || p.soldAt > last ? p.soldAt : last),
              null,
            ),
            hasSale: bought.length > 0,
            hasLesson,
            hasSubscription:
              bought.some((p) => p.planCategory === "Abonementai") ||
              (!!rider.planId && subscriptionPlanIds.has(rider.planId)),
          },
        ];
      })
      .toSorted((a, b) =>
        (b.lastSoldAt ?? b.rider.createdAt).localeCompare(
          a.lastSoldAt ?? a.rider.createdAt,
        ),
      );
  }, [riders, purchases, ridePlans, eventTickets, events]);

  // Paid online passes nobody has attached yet: the buyer has no customer record, so they are listed here by e-mail.
  const buyers = useMemo<PendingBuyerRow[]>(() => {
    const byEmail = new Map<string, PlanPass[]>();
    for (const p of planPasses) {
      if (
        (p.status !== "apmoketa" && p.status !== "dalinai_apmoketa") ||
        p.riderId
      )
        continue;
      const key = p.buyerEmail.trim().toLowerCase() || p.id;
      byEmail.set(key, [...(byEmail.get(key) ?? []), p]);
    }
    return [...byEmail].map(([key, passes]) => ({
      key,
      name: passes[0].buyerName || passes[0].buyerEmail,
      email: passes[0].buyerEmail,
      passes,
      spent: passes.reduce((sum, p) => sum + p.price, 0),
      redeemable: passes.find((p) => p.status === "apmoketa") ?? null,
      partPaid: passes.find((p) => p.status === "dalinai_apmoketa") ?? null,
    }));
  }, [planPasses]);

  const cardRiderIds = useMemo(
    () => new Set(riderCards.map((c) => c.riderId)),
    [riderCards],
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(({ rider }) => {
      return (
        q === "" ||
        `${rider.name} ${rider.surname}`.toLowerCase().includes(q) ||
        (rider.phone ?? "").includes(q) ||
        (rider.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, query]);

  const shownBuyers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q === ""
      ? buyers
      : buyers.filter((b) =>
          `${b.name} ${b.email} ${b.passes.map((p) => `${p.reference} ${p.code ?? ""}`).join(" ")}`
            .toLowerCase()
            .includes(q),
        );
  }, [buyers, query]);
  const total = shown.length + shownBuyers.length;

  if (rebinding) {
    return (
      <RebindBracelet
        rider={rebinding}
        onDone={(message) => {
          setNotice(message);
          setRebinding(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      {notice ? (
        <p className="rounded-xl bg-secondary px-3 py-2 text-sm text-secondary-foreground">
          {notice}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {total} {customerWord(total)}
        </p>
        <Input
          placeholder="Paieška"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-11 w-full sm:w-56"
        />
      </div>

      {total === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Klientų nėra.
        </p>
      ) : (
        <CustomersTable
          rows={shown}
          buyers={shownBuyers}
          onRedeem={setRedeeming}
          cardRiderIds={cardRiderIds}
          onAssign={setRebinding}
        />
      )}
      <PassSheet
        pass={planPasses.find((p) => p.id === viewing) ?? null}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <RedeemPassDialog
        pass={redeeming}
        onClose={(message) => {
          setRedeeming(null);
          if (message) setNotice(message);
        }}
      />
    </div>
  );
}
