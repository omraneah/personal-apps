"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveEntryAction } from "@/app/(journal)/actions";

export type SaveStatus = "saved" | "pending" | "saving" | "error";
type Patch = { title?: string; body?: string; entryDate?: string };

const DEBOUNCE_MS = 800;
const RETRY_MS = 4000;

/**
 * Debounced, serialized autosave. Edits are merged into one pending patch; at most
 * one save is in flight; failures keep the patch and retry. `readBody` is called
 * lazily at save time so the editor is only serialized once per save.
 */
export function useAutosave(entryId: string, readBody: () => string | null) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const pending = useRef<Patch>({});
  const bodyDirty = useRef(false);
  const inFlight = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const readBodyRef = useRef(readBody);
  readBodyRef.current = readBody;

  const hasChanges = () => bodyDirty.current || Object.keys(pending.current).length > 0;

  // Serialize the editor into the pending patch now, while it is guaranteed alive.
  const captureBody = () => {
    if (!bodyDirty.current) return;
    const body = readBodyRef.current(); // null once the editor is destroyed
    if (body !== null) pending.current.body = body;
    bodyDirty.current = false;
  };

  const flush = useCallback(async (): Promise<void> => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    captureBody();
    while (inFlight.current) await inFlight.current;
    captureBody();
    if (!hasChanges()) return;

    const patch: Patch = { ...pending.current };
    pending.current = {};
    setStatus("saving");

    const run = (async () => {
      try {
        const res = await saveEntryAction(entryId, patch);
        // ok:false means the entry no longer exists (e.g. just deleted): nothing to save into.
        if (res.ok) setSavedAt(new Date(res.savedAt));
        setStatus(hasChanges() ? "pending" : "saved");
      } catch {
        // Put the failed patch back underneath anything typed since, then retry.
        pending.current = { ...patch, ...pending.current };
        setStatus("error");
        timer.current = setTimeout(() => void flush(), RETRY_MS);
      }
    })();
    inFlight.current = run;
    await run;
    inFlight.current = null;
    if (hasChanges() && !timer.current) timer.current = setTimeout(() => void flush(), DEBOUNCE_MS);
  }, [entryId]);

  const schedule = useCallback(
    (patch: Patch | "body") => {
      if (patch === "body") bodyDirty.current = true;
      else Object.assign(pending.current, patch);
      setStatus((s) => (s === "saving" ? s : "pending"));
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), DEBOUNCE_MS);
    },
    [flush],
  );

  // Save when the tab is hidden, warn before closing with unsaved text,
  // and flush whatever is left when leaving the entry.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasChanges() || inFlight.current) {
        void flush();
        e.preventDefault();
      }
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onBeforeUnload);
      void flush();
    };
  }, [flush]);

  return { status, savedAt, schedule, flush };
}
