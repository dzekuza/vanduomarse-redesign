"use client";

interface OptionCardProps {
  eyebrow?: string;
  title: string;
  text?: string;
  /** Price or fact line at the bottom, e.g. "20 € / val.". */
  meta?: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** A choice card: dark when picked, like every choice on the site (no radio mark, owner 2026-11-29). */
export function OptionCard({ eyebrow, title, text, meta, selected, disabled, onClick }: OptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`flex min-h-11 w-full flex-col gap-2 border p-5 text-left transition-[color,background-color,border-color,scale] duration-150 ease-out-strong motion-safe:active:scale-99 ${
        disabled ? "cursor-not-allowed border-line text-ink/30" : selected ? "border-ink bg-ink text-dust" : "border-line hover:border-ink"
      }`}
    >
      {eyebrow ? <span className="text-micro uppercase">{eyebrow}</span> : null}
      <span className="text-item font-bold">{title}</span>
      {text ? <span className={`text-xs leading-relaxed ${selected ? "text-dust/75" : disabled ? "" : "text-copy"}`}>{text}</span> : null}
      {meta ? <span className="mt-auto pt-2 text-xs font-bold">{meta}</span> : null}
    </button>
  );
}

/** Small uppercase label above a group of options. */
export function OptionGroupLabel({ children }: { children: string }) {
  return <p className="mb-3 text-micro uppercase text-copy">{children}</p>;
}
