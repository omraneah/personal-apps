"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { CurrentUser } from "@/app/journal/_lib/session";
import { Sidebar, type SidebarEntry } from "./sidebar";

type FocusState = { focus: boolean; toggleFocus: () => void };
const FocusContext = createContext<FocusState>({ focus: false, toggleFocus: () => {} });
export const useFocusMode = () => useContext(FocusContext);

const FOCUS_KEY = "journal:focus";

export function Shell({
  user,
  entries,
  children,
}: {
  user: CurrentUser;
  entries: SidebarEntry[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const onIndex = pathname === "/journal/entries";
  const [focus, setFocus] = useState(false);

  useEffect(() => {
    try {
      setFocus(localStorage.getItem(FOCUS_KEY) === "1");
    } catch {}
  }, []);

  const toggleFocus = useCallback(() => {
    setFocus((f) => {
      try {
        localStorage.setItem(FOCUS_KEY, f ? "0" : "1");
      } catch {}
      return !f;
    });
  }, []);

  // ⌘. / Ctrl+. toggles focus mode; Esc leaves it.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === ".") {
        e.preventDefault();
        toggleFocus();
      } else if (e.key === "Escape" && focus) {
        toggleFocus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus, toggleFocus]);

  // Mobile shows one pane at a time: the list on /entries, the page everywhere else.
  // Desktop always shows the page, and the list unless focus mode is on.
  const sidebarVisibility = `${onIndex ? "flex" : "hidden"} ${focus ? "md:hidden" : "md:flex"}`;
  const mainVisibility = `${onIndex ? "hidden" : "block"} md:block`;

  return (
    <FocusContext.Provider value={{ focus, toggleFocus }}>
      <div className="flex h-dvh overflow-hidden">
        <aside
          className={`${sidebarVisibility} w-full shrink-0 flex-col border-r border-line bg-surface md:w-[320px]`}
        >
          <Sidebar user={user} entries={entries} />
        </aside>
        <main className={`${mainVisibility} min-w-0 flex-1 overflow-y-auto`}>{children}</main>
      </div>
    </FocusContext.Provider>
  );
}
