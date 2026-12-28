"use client";

import type { ReactNode } from "react";

interface EmbeddableFormProps {
  /** Inside another <form> (the reservation flow): render a group, so there is no nested form whose submit reaches the outer one. */
  embedded: boolean;
  /** The react-hook-form `handleSubmit` result. */
  onSubmit: () => Promise<void>;
  /** Accessible name of the group when embedded. */
  label: string;
  className?: string;
  children: ReactNode;
}

/**
 * A form, or (embedded) a group that behaves like one: Enter in a field submits it and nothing else. Its submit button
 * must be `type="button"` calling `onSubmit` when embedded (`submitButtonProps`).
 */
export function EmbeddableForm({
  embedded,
  onSubmit,
  label,
  className,
  children,
}: EmbeddableFormProps) {
  if (!embedded) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          // A portalled dialog's submit still bubbles through React to a form around it.
          e.stopPropagation();
          void onSubmit();
        }}
        noValidate
        className={className}
      >
        {children}
      </form>
    );
  }
  return (
    <div
      role="group"
      aria-label={label}
      className={className}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement))
          return;
        e.preventDefault();
        void onSubmit();
      }}
    >
      {children}
    </div>
  );
}

/** Props for the submit button of an `EmbeddableForm`. */
export const submitButtonProps = (
  embedded: boolean,
  onSubmit: () => Promise<void>,
) =>
  embedded
    ? { type: "button" as const, onClick: () => void onSubmit() }
    : { type: "submit" as const };
