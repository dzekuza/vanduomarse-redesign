import { Button } from "@/components/ui/button";

interface PlacementBarProps {
  chosen: boolean;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Fixed bar while a member picks the spot. */
export function PlacementBar({ chosen, busy, error, onConfirm, onCancel }: PlacementBarProps) {
  return (
    <div role="region" aria-label="Vietos pasirinkimas" className="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-3 border-t border-line bg-foam px-gutter py-4 sm:flex-row sm:items-center sm:justify-between">
      <p role={error ? "alert" : "status"} className={error ? "text-sm text-rust-ink" : "text-sm"}>
        {error ?? (chosen ? "Tinka? Gali dar perkelti, paspausdamas kitą vietą." : "Paspausk laisvą vietą sienoje.")}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" disabled={busy} onClick={onCancel} className="flex-1 sm:flex-none">Atšaukti</Button>
        <Button disabled={!chosen || busy} onClick={onConfirm} className="flex-1 sm:flex-none">{busy ? "Keliama..." : "Kabinti čia"}</Button>
      </div>
    </div>
  );
}
