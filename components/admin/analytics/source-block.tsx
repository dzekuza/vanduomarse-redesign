import type { ReactNode } from "react";
import { AdminSection } from "../admin-section";
import type { SourceResult } from "@/lib/analytics/types";

interface SourceBlockProps<T> {
  title: string;
  description: string;
  result: SourceResult<T>;
  /** Steps shown when the source is not set up yet. */
  setup: ReactNode;
  children: (data: T) => ReactNode;
}

/** One reporting source: its data when it works, what to add when it is not set up, or why it failed. */
export function SourceBlock<T>({ title, description, result, setup, children }: SourceBlockProps<T>) {
  return (
    <AdminSection title={title} description={description}>
      {result.status === "ok" ? (
        children(result.data)
      ) : result.status === "not-configured" ? (
        <div className="max-w-2xl space-y-3 border border-dashed p-6 text-sm">
          <p className="font-bold">Šaltinis dar neprijungtas.</p>
          <div className="space-y-2 text-muted-foreground">{setup}</div>
          <p className="text-muted-foreground">
            Trūksta serverio kintamųjų:{" "}
            {result.missing.map((name, i) => (
              <span key={name}>
                {i > 0 ? ", " : null}
                <code className="font-mono text-foreground">{name}</code>
              </span>
            ))}
            . Pridėkite juos Vercel (Environment Variables) ir perkraukite svetainę.
          </p>
        </div>
      ) : (
        <p role="alert" className="max-w-2xl border border-status-bad p-6 text-sm">
          <span className="font-bold">Nepavyko įkelti duomenų.</span> {result.message}
        </p>
      )}
    </AdminSection>
  );
}
