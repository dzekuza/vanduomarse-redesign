"use client";

import { useAdmin } from "../admin-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { dateKey } from "@/lib/sauna";

/** How many sessions this pirtininkas has coming up, has run, and how many places were taken in them. */
export function OwnSessionStats({ masterId }: { masterId: string }) {
  const { events } = useAdmin();
  const today = dateKey(new Date());
  const mine = events.filter((e) => e.category === "pirtis" && e.saunaMasterId === masterId);
  const upcoming = mine.filter((e) => e.date >= today).length;
  const past = mine.length - upcoming;
  const places = mine.reduce((sum, e) => sum + e.sold, 0);
  const rows = [
    { label: "Būsimi seansai", value: upcoming },
    { label: "Įvykę seansai", value: past },
    { label: "Užimta vietų", value: places },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Mano seansai</CardTitle>
        <CardDescription>Seansai, kuriuos veda jūsų pirtininko įrašas.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-3 gap-3">
          {rows.map((r) => (
            <div key={r.label}>
              <dd className="text-total font-bold tabular-nums">{r.value}</dd>
              <dt className="text-xs text-muted-foreground">{r.label}</dt>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
