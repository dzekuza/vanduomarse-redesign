import type { ReactNode } from "react";

/** The boxed facts at the top of a session, lesson or event popup: date, time, place, free places. */
export function BookingFacts({ facts }: { facts: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {facts.map(([label, value]) => (
        <div key={label} className="space-y-1 border border-line bg-card p-3">
          <dt className="text-micro uppercase text-copy">{label}</dt>
          <dd className="text-xs font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
