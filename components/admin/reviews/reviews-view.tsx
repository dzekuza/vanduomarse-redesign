"use client";

import { useState } from "react";
import { AdminPage } from "../admin-page";
import { useAdmin } from "../admin-store";
import { ReviewCard } from "./review-card";

type Filter = "visi" | "atsake" | "laukia";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "visi", label: "Visi" },
  { id: "atsake", label: "Su įvertinimu" },
  { id: "laukia", label: "Laukiama" },
];

/** Reviews customers left after a visit (ADR-0165) and the requests still waiting for an answer. */
export function ReviewsView() {
  const { reviews } = useAdmin();
  const [filter, setFilter] = useState<Filter>("visi");

  const answered = reviews.filter((r) => r.rating !== null);
  const average = answered.length ? answered.reduce((sum, r) => sum + (r.rating ?? 0), 0) / answered.length : null;
  const rows = reviews.filter((r) => (filter === "visi" ? true : filter === "atsake" ? r.rating !== null : r.rating === null));

  return (
    <AdminPage
      title="Atsiliepimai"
      description="Rytą po apsilankymo klientas gauna SMS ir (arba) el. laišką su nuoroda įvertinti. Siunčiama vieną kartą už rezervaciją, tik patvirtintoms ir apmokėtoms."
    >
      <p className="text-sm">
        <strong>{answered.length}</strong> iš {reviews.length} atsakė
        {average !== null ? <> · vidurkis <strong>{average.toFixed(1).replace(".", ",")}</strong> / 5</> : null}
      </p>
      <div role="group" aria-label="Filtras" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`flex min-h-11 items-center border px-4 text-sm transition-colors ${filter === f.id ? "border-ink bg-ink text-foam" : "bg-card hover:bg-muted"}`}
          >
            {f.label}
          </button>
        ))}
      </div>
      {rows.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <ReviewCard key={r.id} review={r} />
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">Kol kas nėra atsiliepimų. Pirmieji užklausos išsiunčiamos kitą rytą po apsilankymo.</p>
      )}
    </AdminPage>
  );
}
