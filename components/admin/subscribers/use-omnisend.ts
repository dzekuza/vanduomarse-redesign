"use client";

import { useEffect, useState } from "react";
import type { ActionResult } from "@/lib/admin/action-helpers";

/** Runs an Omnisend action when `key` changes. While the new answer is on its way, `data` and `error` are null. */
export function useOmnisend<T>(key: string, load: () => Promise<ActionResult<T>>) {
  const [answer, setAnswer] = useState<{ key: string; result: ActionResult<T> } | null>(null);

  useEffect(() => {
    let current = true;
    const failed = { error: { message: "Nepavyko gauti sąrašo iš Omnisend." } };
    load()
      .catch(() => failed)
      .then((result) => {
        if (current) setAnswer({ key, result });
      });
    return () => {
      current = false;
    };
    // `load` is a new function on every render; `key` says when its arguments changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const result = answer?.key === key ? answer.result : null;
  return { data: result && "data" in result ? result.data : null, error: result && "error" in result ? result.error.message : null };
}
