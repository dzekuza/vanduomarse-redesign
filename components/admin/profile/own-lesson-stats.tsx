"use client";

import { useAdmin } from "../admin-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { dateKey } from "@/lib/sauna";

/** How many group lessons this instructor has coming up, has run, and how many places were taken in them. */
export function OwnLessonStats({ instructorId }: { instructorId: string }) {
  const { events } = useAdmin();
  const today = dateKey(new Date());
  const mine = events.filter((e) => e.category === "akademija" && e.instructorId === instructorId);
  const upcoming = mine.filter((e) => e.date >= today).length;
  const rows = [
    { label: "Būsimos treniruotės", value: upcoming },
    { label: "Įvykusios treniruotės", value: mine.length - upcoming },
    { label: "Užimta vietų", value: mine.reduce((sum, e) => sum + e.sold, 0) },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Mano treniruotės</CardTitle>
        <CardDescription>Grupinės treniruotės, kurias vedate jūs.</CardDescription>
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
