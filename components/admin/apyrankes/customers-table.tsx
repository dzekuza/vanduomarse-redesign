"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PlanBadge } from "./plan-badge";
import { RiderAvatar } from "./rider-avatar";
import { formatDay, formatEur } from "@/lib/admin/format";
import { passOwedAmount } from "@/lib/plan-pass";
import { PURCHASE_PAYMENT_LABELS } from "@/lib/ride-plans";
import type { PlanPass, Purchase, Rider } from "@/lib/admin/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/** Why this customer is listed: bought at the till (Pardavimas), has a subscription (Abonementas), signed up to a lesson (Pamoka). */
function CustomerTags({ sale, subscription, lesson, className }: { sale: boolean; subscription: boolean; lesson: boolean; className?: string }) {
  const tags = [sale && "Pardavimas", subscription && "Abonementas", lesson && "Pamoka"].filter((t): t is string => t !== false);
  if (tags.length === 0) return null;
  return (
    <span className={cn("flex flex-wrap gap-1", className)}>
      {tags.map((tag) => (
        <span key={tag} className="rounded-full border border-border px-2 py-0.5 text-xs font-bold text-muted-foreground">
          {tag}
        </span>
      ))}
    </span>
  );
}

/** Online pass payment: Pilnas (paid in full) or Dalinai (half paid, the rest owed). */
function PassPayment({ pass }: { pass: PlanPass }) {
  const split = pass.status === "dalinai_apmoketa";
  return (
    <span className="block">
      <span className="font-bold">{split ? "Dalinai" : "Pilnas"}</span>
      {split ? <span className="block text-xs text-muted-foreground">liko {formatEur(passOwedAmount(pass))}</span> : null}
    </span>
  );
}

/** Till purchases are paid at once: Pilnas, with how (the latest purchase's method). */
function RiderPayment({ purchases }: { purchases: readonly Purchase[] }) {
  const latest = purchases.reduce((a, b) => (b.soldAt > a.soldAt ? b : a));
  return (
    <span className="block">
      <span className="font-bold">Pilnas</span>
      {latest.paymentMethod ? <span className="block text-xs text-muted-foreground">{PURCHASE_PAYMENT_LABELS[latest.paymentMethod]}</span> : null}
    </span>
  );
}

export interface CustomerRow {
  rider: Rider;
  purchases: Purchase[];
  spent: number;
  lastSoldAt: string | null;
  /** Tags: a till purchase, a subscription plan, a lesson sign-up. */
  hasSale: boolean;
  hasSubscription: boolean;
  hasLesson: boolean;
}

/** A buyer of an online pass who has no customer record yet (ADR-0109); grouped by e-mail. */
export interface PendingBuyerRow {
  key: string;
  name: string;
  email: string;
  passes: PlanPass[];
  spent: number;
  /** The first paid pass that can be attached now (a part-paid one has no code yet). */
  redeemable: PlanPass | null;
  /** The first part-paid pass, whose balance is still owed. */
  partPaid: PlanPass | null;
}

interface CustomersTableProps {
  rows: readonly CustomerRow[];
  /** Online buyers not yet attached to a customer. */
  buyers?: readonly PendingBuyerRow[];
  /** Start attaching this pass to a customer. */
  onRedeem?: (pass: PlanPass) => void;
  /** Open this part-paid pass to see and send the balance link. */
  onViewPass?: (pass: PlanPass) => void;
  /** Customers who have a bracelet bound. */
  cardRiderIds: ReadonlySet<string>;
  /** Start assigning or replacing this customer's bracelet. */
  onAssign: (rider: Rider) => void;
}

/** The Wake > Klientai table: who, tags, current plan, purchases, bracelet and total spent; a row opens the profile. */
export function CustomersTable({ rows, buyers = [], onRedeem, onViewPass, cardRiderIds, onAssign }: CustomersTableProps) {
  const router = useRouter();
  return (
    <Card className="overflow-hidden p-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Klientas</TableHead>
            <TableHead className="hidden w-40 sm:table-cell">Dabartinis planas</TableHead>
            <TableHead className="hidden md:table-cell">Mokėjimas</TableHead>
            <TableHead className="hidden md:table-cell">Pirkimai</TableHead>
            <TableHead className="hidden lg:table-cell">Apyrankė</TableHead>
            <TableHead className="text-right">Suma</TableHead>
            <TableHead className="pr-4 text-right">
              <span className="sr-only">Veiksmai</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ rider, purchases: bought, spent, lastSoldAt, hasSale, hasSubscription, hasLesson }) => (
            <TableRow key={rider.id} className="cursor-pointer" onClick={() => router.push(`/admin/klientai/${rider.id}`)}>
              <TableCell className="pl-4">
                <Link href={`/admin/klientai/${rider.id}`} onClick={(e) => e.stopPropagation()} className="flex min-h-11 min-w-0 items-center gap-3 outline-none focus-visible:ring-3 focus-visible:ring-ring">
                  <RiderAvatar name={rider.name} surname={rider.surname} avatarPath={rider.avatarPath} />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">
                      {rider.name} {rider.surname}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{rider.phone || rider.email || "Nėra kontaktų"}</span>
                    <PlanBadge planId={rider.planId} className="mt-1 sm:hidden" />
                    <CustomerTags sale={hasSale} subscription={hasSubscription} lesson={hasLesson} className="mt-1" />
                  </span>
                </Link>
              </TableCell>
              <TableCell className="hidden w-40 max-w-40 whitespace-normal sm:table-cell">
                <PlanBadge planId={rider.planId} className="max-w-full flex-wrap" />
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {bought.length === 0 ? <span className="text-xs text-muted-foreground">-</span> : <RiderPayment purchases={bought} />}
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {bought.length === 0 ? (
                  <span className="text-xs text-muted-foreground">-</span>
                ) : (
                  <>
                    <span className="block">{bought.length}</span>
                    {lastSoldAt ? <span className="block text-xs text-muted-foreground">paskutinis {formatDay(lastSoldAt.slice(0, 10))}</span> : null}
                  </>
                )}
              </TableCell>
              <TableCell className="hidden lg:table-cell">{cardRiderIds.has(rider.id) ? "Priskirta" : <span className="text-xs text-muted-foreground">Nėra</span>}</TableCell>
              <TableCell className="text-right font-display text-sm font-bold tabular-nums">{formatEur(spent)}</TableCell>
              <TableCell className="pr-4 text-right">
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAssign(rider);
                  }}
                >
                  {cardRiderIds.has(rider.id) ? "Pakeisti apyrankę" : "Priskirti apyrankę"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {buyers.map((b) => (
            <TableRow key={b.key}>
              <TableCell className="pl-4">
                <span className="flex min-h-11 min-w-0 items-center gap-3">
                  <RiderAvatar name={b.name} surname="" avatarPath={null} />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{b.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{b.email}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      <span className="rounded-full border border-border px-2 py-0.5 text-xs font-bold text-muted-foreground">Abonementas</span>
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-secondary-foreground">Neregistruotas</span>
                    </span>
                  </span>
                </span>
              </TableCell>
              <TableCell className="hidden w-40 max-w-40 whitespace-normal sm:table-cell">
                <span className="block text-sm break-words">{b.passes.map((p) => p.planName).join(", ")}</span>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {b.passes.map((p) => (
                  <PassPayment key={p.id} pass={p} />
                ))}
              </TableCell>
              <TableCell className="hidden md:table-cell">{b.passes.length}</TableCell>
              <TableCell className="hidden lg:table-cell">
                <span className="text-xs text-muted-foreground">Nėra</span>
              </TableCell>
              <TableCell className="text-right font-display text-sm font-bold tabular-nums">{formatEur(b.spent)}</TableCell>
              <TableCell className="pr-4 text-right">
                {b.redeemable && onRedeem ? (
                  <Button size="sm" className="min-h-11" onClick={() => onRedeem(b.redeemable!)}>
                    Priskirti abonementą
                  </Button>
                ) : b.partPaid && onViewPass ? (
                  <Button size="sm" variant="outline" className="min-h-11" onClick={() => onViewPass(b.partPaid!)}>
                    Likutis {formatEur(passOwedAmount(b.partPaid))}
                  </Button>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
