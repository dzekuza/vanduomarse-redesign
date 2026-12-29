import { ArrowLeftIcon } from "@phosphor-icons/react";

/** Back to the popup or the choices before this one, keeping what was picked (owner, 2026-12-29). */
export function DialogBackButton({ disabled, onClick }: { disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-xs font-bold underline underline-offset-4 hover:text-rust disabled:opacity-50">
      <ArrowLeftIcon size={16} aria-hidden />
      Grįžti ir keisti
    </button>
  );
}
