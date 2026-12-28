export function OmnisendStatus({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="text-sm font-bold">
      {error} Pabandyk perkrauti puslapį.
    </p>
  ) : (
    <p role="status" className="py-12 text-center text-sm text-muted-foreground">
      Kraunama iš Omnisend…
    </p>
  );
}
