"use client";

import { AddressBookIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { AdminPage } from "../admin-page";
import { useAdmin } from "../admin-store";
import { AdminTabsList } from "../admin-toolbar";
import { SubscribersPanel } from "../subscribers/subscribers-view";
import { KlientaiBulkBar } from "./klientai-bulk-bar";
import { KlientaiTable } from "./klientai-table";
import { RebindBracelet } from "../apyrankes/rebind-bracelet";
import { CUSTOMER_SEGMENTS, segmentRiders, type CustomerSegment } from "@/lib/admin/customer-segments";
import type { Rider } from "@/lib/admin/types";
import type { Subscriber } from "@/lib/subscribers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";

const PAGE_SIZE = 25;

/** Lithuanian plural: 1 klientas, 2-9 klientai, 10-20 klientų, 21 klientas, 22-29 klientai. */
function customerWord(n: number) {
  const last = n % 10;
  if (n % 100 >= 10 && n % 100 <= 20) return "klientų";
  return last === 1 ? "klientas" : last === 0 ? "klientų" : "klientai";
}

const RIDER_TABS = [{ id: "visi", label: "Visi" }, ...CUSTOMER_SEGMENTS] as const;
type Tab = (typeof RIDER_TABS)[number]["id"] | "omnisend";

const DESCRIPTION = "Visi klientai: kontaktai, rezervacijos, pirkimai, dokumentai ir komentarai.";

interface KlientaiViewProps {
  isOwner: boolean;
  /** Loaded by the page only on the Omnisend tab; null when Omnisend did not answer. */
  subscribers: Subscriber[] | null | undefined;
}

/**
 * `/admin/klientai`: every customer (riders, incl. bulk-imported Grabby contacts), split into tabs by the service used,
 * plus the owner's Omnisend subscribers. The tab lives in `?skiltis=`. ADR-0042, ADR-0214
 */
export function KlientaiView({ isOwner, subscribers }: KlientaiViewProps) {
  const { riders, riderCards, riderAccountIds, purchases, bookings, quadRentals, tourTickets, eventTickets, events, coupons } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [rebinding, setRebinding] = useState<Rider | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Ticked customers. Cleared whenever the visible list changes (search, tab, page), so nothing out of sight can be removed.
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  const requested = searchParams.get("skiltis");
  const urlTab: Tab =
    requested === "omnisend" && isOwner ? "omnisend" : (RIDER_TABS.find((t) => t.id === requested)?.id ?? "visi");
  const [tab, setOptimisticTab] = useOptimistic(urlTab);
  const [loading, startTransition] = useTransition();

  const accountIds = useMemo(() => new Set(riderAccountIds), [riderAccountIds]);

  const segments = useMemo(
    () => segmentRiders({ riders, riderCards, purchases, bookings, quadRentals, tourTickets, eventTickets, events }),
    [riders, riderCards, purchases, bookings, quadRentals, tourTickets, eventTickets, events],
  );
  const count = (id: "visi" | CustomerSegment) => (id === "visi" ? riders.length : riders.filter((r) => segments[id].has(r.id)).length);

  function selectTab(next: string) {
    setPage(1);
    setSelected(new Set());
    // The subscriber list comes from the server, so switching there takes a moment: highlight the tab straight away.
    startTransition(() => {
      setOptimisticTab(next as Tab);
      router.replace(next === "visi" ? pathname : `${pathname}?skiltis=${next}`, { scroll: false });
    });
  }

  const lastActivity = useMemo(() => {
    const byRider = new Map<string, string>();
    const bump = (riderId: string | undefined, at: string) => {
      if (!riderId) return;
      const prev = byRider.get(riderId);
      if (!prev || at > prev) byRider.set(riderId, at);
    };
    for (const p of purchases) bump(p.riderId, p.soldAt);
    for (const b of bookings) bump(b.riderId, b.createdAt);
    for (const q of quadRentals) bump(q.riderId, q.createdAt);
    for (const t of [...tourTickets, ...eventTickets]) bump(t.riderId, t.createdAt);
    for (const c of coupons) bump(c.riderId, c.createdAt);
    return byRider;
  }, [purchases, bookings, quadRentals, tourTickets, eventTickets, coupons]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = riders.filter((r) => {
      const matchesQuery =
        q === "" || `${r.name} ${r.surname}`.toLowerCase().includes(q) || (r.phone ?? "").includes(q) || (r.email ?? "").toLowerCase().includes(q);
      return matchesQuery && (tab === "visi" || tab === "omnisend" || segments[tab].has(r.id));
    });
    return rows.toSorted((a, b) => (lastActivity.get(b.id) ?? b.createdAt).localeCompare(lastActivity.get(a.id) ?? a.createdAt));
  }, [riders, query, lastActivity, tab, segments]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // Clamp rather than reset on every filtered-length change: a page past the end (e.g. after a search) just snaps back to the last one.
  const currentPage = Math.min(page, pageCount);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function changePage(next: number) {
    setPage(next);
    setSelected(new Set());
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(paged.map((r) => r.id)) : new Set());
  }

  if (rebinding) {
    return (
      <AdminPage title="Klientai" description={DESCRIPTION}>
        <RebindBracelet
          rider={rebinding}
          onDone={(message) => {
            setNotice(message);
            setRebinding(null);
          }}
        />
      </AdminPage>
    );
  }

  const tabs = isOwner ? [...RIDER_TABS, { id: "omnisend", label: "Omnisend" } as const] : RIDER_TABS;

  return (
    <AdminPage title="Klientai" description={DESCRIPTION}>
      {notice ? <p className="rounded-xl bg-secondary px-3 py-2 text-sm text-secondary-foreground">{notice}</p> : null}

      <Tabs value={tab} onValueChange={selectTab}>
        <AdminTabsList>
          {tabs.map((t) => (
            <TabsTrigger key={t.id} value={t.id} className="min-h-11 flex-none px-4">
              {t.label}
              {t.id === "omnisend" ? null : <span className="tabular-nums text-muted-foreground">{count(t.id)}</span>}
            </TabsTrigger>
          ))}
        </AdminTabsList>

        <TabsContent value={tab} className="mt-4 space-y-4">
          {tab === "omnisend" ? (
            loading || subscribers === undefined ? (
              <p role="status" className="py-12 text-center text-sm text-muted-foreground">
                Kraunama iš Omnisend…
              </p>
            ) : (
              <SubscribersPanel subscribers={subscribers} />
            )
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  {filtered.length} {customerWord(filtered.length)}
                </p>
                <Input
                  aria-label="Paieška"
                  placeholder="Paieška"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                    setSelected(new Set());
                  }}
                  className="min-h-11 w-full sm:w-56"
                />
              </div>

              {filtered.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-12 text-center">
                  <div className="flex size-14 items-center justify-center rounded-full bg-muted">
                    <AddressBookIcon size={28} className="text-muted-foreground" />
                  </div>
                  <p className="text-sm font-bold">Klientų nėra</p>
                </div>
              ) : (
                <>
                  {selected.size > 0 ? <KlientaiBulkBar ids={[...selected]} onClear={() => setSelected(new Set())} /> : null}
                  <KlientaiTable
                    riders={paged}
                    riderCards={riderCards}
                    accountIds={accountIds}
                    lastActivity={lastActivity}
                    onRebind={setRebinding}
                    selected={selected}
                    onToggle={toggle}
                    onToggleAll={toggleAll}
                  />

                  {pageCount > 1 ? (
                    <div className="flex items-center justify-between gap-3 pt-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="min-h-11 min-w-11"
                        aria-label="Ankstesnis puslapis"
                        disabled={currentPage <= 1}
                        onClick={() => changePage(currentPage - 1)}
                      >
                        <CaretLeftIcon size={18} />
                      </Button>
                      <p className="text-sm text-muted-foreground">
                        {currentPage} / {pageCount}
                      </p>
                      <Button
                        variant="outline"
                        size="icon"
                        className="min-h-11 min-w-11"
                        aria-label="Kitas puslapis"
                        disabled={currentPage >= pageCount}
                        onClick={() => changePage(currentPage + 1)}
                      >
                        <CaretRightIcon size={18} />
                      </Button>
                    </div>
                  ) : null}
                </>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </AdminPage>
  );
}
