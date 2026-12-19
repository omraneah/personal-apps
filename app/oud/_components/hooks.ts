"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Locale } from "../_lib/i18n";
import type { NameStyle } from "../_lib/music";
import { startTransport, type Transport, type TransportOptions } from "../_lib/transport";

export const NameStyleContext = createContext<NameStyle>("solfege");
export const useNameStyle = () => useContext(NameStyleContext);

export const LocaleContext = createContext<Locale>("en");
export const useLocale = () => useContext(LocaleContext);

/** A component's copy in the reader's language. Tables are typed by their English half. */
export function useText<T>(table: Readonly<Record<Locale, T>>): T {
  return table[useLocale()];
}

/** State mirrored to localStorage. Reads after mount, so server and first client render agree. */
export function usePersistentState<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(key);
      if (stored !== null) setValue(JSON.parse(stored) as T);
    } catch {
      // Unreadable or blocked storage: keep the default.
    }
  }, [key]);
  const set = useCallback(
    (next: T) => {
      setValue(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Storage full or blocked: the setting lasts for this visit only.
      }
    },
    [key],
  );
  return [value, set];
}

interface PlaybackHandlers {
  onFrame: (beat: number) => void;
  onEnd?: () => void;
}

/** Runs one transport at a time and reports its beat on every animation frame. */
export function usePlayback() {
  const [playing, setPlaying] = useState(false);
  const transport = useRef<Transport | null>(null);
  const frame = useRef(0);

  const halt = useCallback(() => {
    transport.current?.stop();
    transport.current = null;
    cancelAnimationFrame(frame.current);
  }, []);

  const stop = useCallback(() => {
    halt();
    setPlaying(false);
  }, [halt]);

  const start = useCallback(
    (options: Omit<TransportOptions, "onEnded">, { onFrame, onEnd }: PlaybackHandlers) => {
      halt();
      const current: Transport = startTransport({
        ...options,
        onEnded: () => {
          cancelAnimationFrame(frame.current);
          if (transport.current === current) transport.current = null;
          setPlaying(false);
          onEnd?.();
        },
      });
      transport.current = current;
      setPlaying(true);
      const loop = () => {
        if (transport.current !== current) return;
        onFrame(current.beat());
        frame.current = requestAnimationFrame(loop);
      };
      frame.current = requestAnimationFrame(loop);
    },
    [halt],
  );

  const setBpm = useCallback((bpm: number) => transport.current?.setBpm(bpm), []);

  useEffect(() => halt, [halt]);

  return { playing, start, stop, setBpm };
}

/** Space bar toggles playback, unless a control has focus (it handles Space itself). */
export function useSpaceToggle(toggle: () => void) {
  const latest = useRef(toggle);
  useEffect(() => {
    latest.current = toggle;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, button, [role=button]")) return;
      event.preventDefault();
      latest.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
