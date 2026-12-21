"use client";

import { CopyIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { useAdmin } from "../admin-store";
import { formatDay, formatEur } from "@/lib/admin/format";
import { usePirtininkas } from "./use-pirtininkas";
import type { ManagedEvent } from "@/lib/admin/types";
import { dateKey } from "@/lib/sauna";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const PAGE = 20;

/** "Istorija": past sauna sessions, newest first, each with "Dubliuoti" to plan a new one like it. */
export function SaunaSessionHistory({ onDuplicate }: { onDuplicate: (event: ManagedEvent) => void }) {
  const { events, programs, saunaMasters } = useAdmin();
  const { mine } = usePirtininkas();
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const today = dateKey(new Date());
  const needle = query.trim().toLocaleLowerCase("lt");
  const past = events
    .filter((e) => e.category === "pirtis" && mine(e) && e.date < today && (!needle || e.title.toLocaleLowerCase("lt").includes(needle)))
    .toSorted((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));

  const detail = (e: ManagedEvent) =>
    [
      programs.find((p) => p.id === e.programId)?.name ?? "Be programos",
      saunaMasters.find((m) => m.id === e.saunaMasterId)?.name ?? "Be pirtininko",
      e.price === null ? "Nemok." : formatEur(e.price),
      e.capacity ? `${e.sold + e.held} / ${e.capacity} vietų` : `Registracijų: ${e.sold + e.held} asm.`,
    ].join(" · ");

  return (
    <div className="space-y-3">
      <div className="relative">
        <MagnifyingGlassIcon size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE);
          }}
          placeholder="Ieškoti pagal pavadinimą"
          aria-label="Ieškoti praėjusių seansų"
          className="min-h-11 pl-9"
        />
      </div>
      <div className="divide-y">
        {past.length === 0 ? <p className="py-3 text-sm text-muted-foreground">{needle ? "Nieko nerasta." : "Praėjusių seansų dar nėra."}</p> : null}
        {past.slice(0, shown).map((e) => (
          <div key={e.id} className="flex items-center gap-3 py-3 first:pt-0">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{e.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {formatDay(e.date)} · {e.time}
                {e.durationMinutes ? ` · ${e.durationMinutes} min.` : ""}
              </p>
              <p className="truncate text-xs text-muted-foreground">{detail(e)}</p>
            </div>
            <Button variant="outline" className="min-h-11 shrink-0" onClick={() => onDuplicate(e)} aria-label={`Dubliuoti „${e.title}“`}>
              <CopyIcon size={18} /> <span className="hidden sm:inline">Dubliuoti</span>
            </Button>
          </div>
        ))}
      </div>
      {past.length > shown ? (
        <Button variant="ghost" className="min-h-11 w-full" onClick={() => setShown((n) => n + PAGE)}>
          Rodyti daugiau ({past.length - shown})
        </Button>
      ) : null}
    </div>
  );
}
