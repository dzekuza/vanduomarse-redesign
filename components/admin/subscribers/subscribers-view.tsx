"use client";

import { CaretLeftIcon, CaretRightIcon, DownloadSimpleIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { AdminPage } from "../admin-page";
import { SubscribersTable } from "./subscribers-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { exportFileName } from "@/lib/admin/export";
import { downloadText } from "@/lib/download";
import { todayKey } from "@/lib/sauna";
import { SOURCE_LABEL, subscribersToCsv, type Subscriber, type SubscriberSource } from "@/lib/subscribers";

const PAGE_SIZE = 50;
const TITLE = "Prenumeratoriai";
const DESCRIPTION = "Kas užsiprenumeravo naujienas svetainėje: poraštės ir pop-up formos. Duomenys iš Omnisend.";
const FILTERS: { id: SubscriberSource | "all"; label: string }[] = [
  { id: "all", label: "Visi" },
  { id: "footer", label: SOURCE_LABEL.footer },
  { id: "popup", label: SOURCE_LABEL.popup },
];

/** `/admin/prenumeratoriai` (owner): website newsletter signups with a source filter, search and CSV export. ADR-0179 */
export function SubscribersView({ subscribers }: { subscribers: Subscriber[] | null }) {
  const [source, setSource] = useState<SubscriberSource | "all">("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  if (!subscribers) {
    return (
      <AdminPage title={TITLE} description={DESCRIPTION}>
        <p role="alert" className="text-sm font-bold">
          Nepavyko gauti sąrašo iš Omnisend. Pabandyk perkrauti puslapį.
        </p>
      </AdminPage>
    );
  }

  const q = query.trim().toLowerCase();
  const inSource = (s: Subscriber, id: SubscriberSource | "all") => id === "all" || s.sources.includes(id);
  const filtered = subscribers.filter((s) => inSource(s, source) && `${s.email} ${s.name}`.toLowerCase().includes(q));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);

  return (
    <AdminPage
      title={TITLE}
      description={DESCRIPTION}
      actions={
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          disabled={filtered.length === 0}
          onClick={() => downloadText(subscribersToCsv(filtered), exportFileName("prenumeratoriai", todayKey()))}
        >
          <DownloadSimpleIcon size={18} aria-hidden />
          Eksportuoti CSV
        </Button>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Button
              key={f.id}
              type="button"
              variant={source === f.id ? "default" : "outline"}
              aria-pressed={source === f.id}
              className="min-h-11"
              onClick={() => {
                setSource(f.id);
                setPage(1);
              }}
            >
              {f.label} ({subscribers.filter((s) => inSource(s, f.id)).length})
            </Button>
          ))}
        </div>
        <Input
          aria-label="Paieška"
          placeholder="Paieška"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          className="min-h-11 w-full sm:w-56"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm font-bold">Prenumeratorių nėra</p>
      ) : (
        <SubscribersTable subscribers={filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)} />
      )}

      {pageCount > 1 ? (
        <div className="flex items-center justify-between gap-3 pt-2">
          <Button variant="outline" size="icon" className="min-h-11 min-w-11" aria-label="Ankstesnis puslapis" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
            <CaretLeftIcon size={18} />
          </Button>
          <p className="text-sm text-muted-foreground">
            {currentPage} / {pageCount}
          </p>
          <Button variant="outline" size="icon" className="min-h-11 min-w-11" aria-label="Kitas puslapis" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>
            <CaretRightIcon size={18} />
          </Button>
        </div>
      ) : null}
    </AdminPage>
  );
}
