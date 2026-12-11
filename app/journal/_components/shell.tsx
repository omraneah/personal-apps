"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { JournalSummary } from "@/app/journal/_lib/journals";
import type { CurrentUser } from "@/app/journal/_lib/session";
import { SidebarIcon } from "./icons";
import { Sidebar, type SidebarEntry } from "./sidebar";

const COLLAPSED_KEY = "journal:sidebar-collapsed";
const WIDTH_KEY = "journal:sidebar-width";
const DEFAULT_WIDTH = 320;
const MIN_WIDTH = 240;
const MAX_WIDTH = 480;

const clampWidth = (w: number) => Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(w)));

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export function Shell({
  user,
  journals,
  activeJournalId,
  entries,
  children,
}: {
  user: CurrentUser;
  journals: JournalSummary[];
  activeJournalId: string;
  entries: SidebarEntry[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const onIndex = pathname === "/journal/entries";
  const [collapsed, setCollapsed] = useState(false);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const widthRef = useRef(DEFAULT_WIDTH);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1");
      const stored = Number(localStorage.getItem(WIDTH_KEY));
      if (stored) {
        widthRef.current = clampWidth(stored);
        setWidth(widthRef.current);
      }
    } catch {}
  }, []);

  const toggleSidebar = useCallback(() => {
    setCollapsed((c) => {
      save(COLLAPSED_KEY, c ? "0" : "1");
      return !c;
    });
  }, []);

  const resizeTo = useCallback((w: number) => {
    widthRef.current = clampWidth(w);
    setWidth(widthRef.current);
  }, []);

  // ⌘. / Ctrl+. shows or hides the sidebar.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === ".") {
        e.preventDefault();
        toggleSidebar();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleSidebar]);

  // Drag the sidebar's right edge. The sidebar starts at x=0, so the pointer's x is the width.
  function startResize(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    document.body.style.userSelect = "none";
    const onMove = (ev: PointerEvent) => resizeTo(ev.clientX);
    const onEnd = () => {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onEnd);
      handle.removeEventListener("pointercancel", onEnd);
      document.body.style.userSelect = "";
      save(WIDTH_KEY, String(widthRef.current));
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onEnd);
    handle.addEventListener("pointercancel", onEnd);
  }

  function resizeWithKeys(e: React.KeyboardEvent<HTMLDivElement>) {
    const step = e.key === "ArrowLeft" ? -16 : e.key === "ArrowRight" ? 16 : 0;
    if (!step) return;
    e.preventDefault();
    resizeTo(widthRef.current + step);
    save(WIDTH_KEY, String(widthRef.current));
  }

  function resetWidth() {
    resizeTo(DEFAULT_WIDTH);
    save(WIDTH_KEY, String(DEFAULT_WIDTH));
  }

  // Mobile shows one pane at a time: the list on /entries, the page everywhere else.
  // Desktop always shows the page, plus either the sidebar or, when collapsed, a slim rail.
  const sidebarVisibility = `${onIndex ? "flex" : "hidden"} ${collapsed ? "md:hidden" : "md:flex"}`;
  const mainVisibility = `${onIndex ? "hidden" : "block"} md:block`;

  return (
    <div className="flex h-dvh overflow-hidden">
      {collapsed && (
        <div className="hidden w-[52px] shrink-0 flex-col items-center border-r border-line bg-surface pt-5 md:flex">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Show sidebar"
            title="Show sidebar (⌘.)"
            className="rounded-lg p-2 text-muted transition hover:bg-paper hover:text-ink"
          >
            <SidebarIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
      )}
      <aside
        style={{ "--sidebar-w": `${width}px` } as React.CSSProperties}
        className={`${sidebarVisibility} relative w-full shrink-0 flex-col border-r border-line bg-surface md:w-[var(--sidebar-w)]`}
      >
        <Sidebar
          user={user}
          journals={journals}
          activeJournalId={activeJournalId}
          entries={entries}
          onCollapse={toggleSidebar}
        />
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuemin={MIN_WIDTH}
          aria-valuemax={MAX_WIDTH}
          aria-valuenow={width}
          tabIndex={0}
          title="Drag to resize · double-click to reset"
          onPointerDown={startResize}
          onKeyDown={resizeWithKeys}
          onDoubleClick={resetWidth}
          className="group absolute inset-y-0 -right-1 z-10 hidden w-2 cursor-col-resize focus:outline-none md:block"
        >
          <span className="mx-auto block h-full w-px bg-transparent transition group-hover:bg-accent/60 group-focus-visible:bg-accent/60" />
        </div>
      </aside>
      <main className={`${mainVisibility} min-w-0 flex-1 overflow-y-auto`}>{children}</main>
    </div>
  );
}
