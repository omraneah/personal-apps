"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import { deleteEntryAction, moveEntryAction } from "@/app/journal/actions";
import { formatLongDate, formatWeekday } from "@/app/journal/_lib/dates";
import { CalendarIcon, ChevronDownIcon, ChevronLeftIcon, TrashIcon } from "./icons";
import { useAutosave, type SaveStatus } from "./use-autosave";

export type EditableEntry = { id: string; journalId: string; title: string; body: string; entryDate: string };

export function EntryEditor({
  entry,
  journals,
}: {
  entry: EditableEntry;
  journals: { id: string; name: string }[];
}) {
  const [title, setTitle] = useState(entry.title);
  const [entryDate, setEntryDate] = useState(entry.entryDate);
  const [words, setWords] = useState(0);
  const editorRef = useRef<Editor | null>(null);

  const { status, savedAt, schedule } = useAutosave(entry.id, () => {
    const ed = editorRef.current;
    return ed && !ed.isDestroyed ? ed.getMarkdown().trimEnd() : null;
  });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: true },
        underline: false, // no Markdown equivalent; keeps stored bodies clean
      }),
      Markdown,
      CharacterCount,
      Placeholder.configure({ placeholder: "Dear diary…" }),
    ],
    content: entry.body,
    contentType: "markdown",
    editorProps: {
      attributes: { class: "prose-journal min-h-[45vh]", "aria-label": "Entry" },
    },
    onCreate: ({ editor }) => {
      editorRef.current = editor;
      setWords(editor.storage.characterCount.words());
      if (!entry.title && !entry.body) document.getElementById("entry-title")?.focus();
    },
    onUpdate: ({ editor }) => {
      setWords(editor.storage.characterCount.words());
      schedule("body");
    },
  });

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-line/70 bg-canvas/85 px-3 backdrop-blur md:px-6">
        <div className="flex min-w-0 items-center gap-1">
          <Link href="/journal/entries" aria-label="All entries" className="rounded-lg p-2 text-muted hover:bg-paper hover:text-ink md:hidden">
            <ChevronLeftIcon className="h-5 w-5" />
          </Link>
          <DatePicker
            value={entryDate}
            onChange={(d) => {
              setEntryDate(d);
              schedule({ entryDate: d });
            }}
          />
          {journals.length > 1 && (
            <JournalPicker entryId={entry.id} journalId={entry.journalId} journals={journals} className="hidden sm:flex" />
          )}
        </div>
        <div className="flex items-center gap-1">
          <SaveIndicator status={status} savedAt={savedAt} />
          <DeleteButton entryId={entry.id} />
        </div>
      </header>

      <div className="flex-1 px-3 py-6 md:px-10 md:py-12">
        <article className="mx-auto max-w-[740px] rounded-2xl border border-line/80 bg-paper px-6 pb-16 pt-10 shadow-[0_24px_70px_-45px_rgba(0,0,0,0.55)] md:px-16 md:pt-14">
          {journals.length > 1 && (
            <JournalPicker
              entryId={entry.id}
              journalId={entry.journalId}
              journals={journals}
              className="-ml-2.5 mb-3 flex w-fit sm:hidden"
            />
          )}
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
            {formatWeekday(entryDate)}
          </p>
          <p className="mt-1 text-sm text-muted">{formatLongDate(entryDate)}</p>

          <input
            id="entry-title"
            value={title}
            maxLength={300}
            onChange={(e) => {
              setTitle(e.target.value);
              schedule({ title: e.target.value });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || (e.key === "ArrowDown" && !e.shiftKey)) {
                e.preventDefault();
                editor?.commands.focus("start");
              }
            }}
            placeholder="Title"
            aria-label="Title"
            className="mt-6 w-full bg-transparent font-writing text-3xl font-medium leading-tight tracking-tight text-ink placeholder:text-muted/50 focus:outline-none md:text-[2.5rem]"
          />

          <Toolbar editor={editor} />
          <EditorContent editor={editor} className="mt-6" />
        </article>

        <p className="mx-auto mt-4 max-w-[740px] px-2 text-right text-xs text-muted">
          {words} {words === 1 ? "word" : "words"}
        </p>
      </div>
    </div>
  );
}

// ── Pieces ───────────────────────────────────────────────────────────────────

function formattingState(e: Editor) {
  return {
    bold: e.isActive("bold"),
    italic: e.isActive("italic"),
    strike: e.isActive("strike"),
    h2: e.isActive("heading", { level: 2 }),
    quote: e.isActive("blockquote"),
    bullet: e.isActive("bulletList"),
    ordered: e.isActive("orderedList"),
  };
}

function Toolbar({ editor }: { editor: Editor | null }) {
  const tracked = useEditorState({
    editor,
    selector: ({ editor: e }) => (e ? formattingState(e) : null),
  });
  // The hook can lag one transaction behind when the editor first appears.
  const state = tracked ?? (editor ? formattingState(editor) : null);
  if (!editor || !state) return <div className="mt-6 h-[45px]" />;

  const chain = () => editor.chain().focus();
  const buttons: { label: string; title: string; active: boolean; run: () => void; className?: string }[] = [
    { label: "B", title: "Bold (⌘B)", active: state.bold, run: () => chain().toggleBold().run(), className: "font-bold" },
    { label: "I", title: "Italic (⌘I)", active: state.italic, run: () => chain().toggleItalic().run(), className: "italic font-serif" },
    { label: "S", title: "Strikethrough", active: state.strike, run: () => chain().toggleStrike().run(), className: "line-through" },
    { label: "H", title: "Heading", active: state.h2, run: () => chain().toggleHeading({ level: 2 }).run(), className: "font-semibold" },
    { label: "“", title: "Quote", active: state.quote, run: () => chain().toggleBlockquote().run(), className: "text-lg leading-none" },
    { label: "•", title: "Bulleted list", active: state.bullet, run: () => chain().toggleBulletList().run(), className: "text-lg leading-none" },
    { label: "1.", title: "Numbered list", active: state.ordered, run: () => chain().toggleOrderedList().run(), className: "text-xs font-semibold" },
    { label: "—", title: "Divider", active: false, run: () => chain().setHorizontalRule().run() },
  ];

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="sticky top-14 z-10 -mx-2 mt-6 flex flex-wrap gap-0.5 border-b border-line/60 bg-paper px-1 py-1.5"
    >
      {buttons.map((b) => (
        <button
          key={b.title}
          type="button"
          title={b.title}
          aria-label={b.title}
          aria-pressed={b.active}
          onMouseDown={(e) => e.preventDefault()}
          onClick={b.run}
          className={`flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm transition ${b.active ? "bg-accent/15 text-accent" : "text-muted hover:bg-canvas/60 hover:text-ink"} ${b.className ?? ""}`}
        >
          {b.label}
        </button>
      ))}
    </div>
  );
}

function DatePicker({ value, onChange }: { value: string; onChange: (d: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          const el = input.current;
          if (!el) return;
          try {
            el.showPicker();
          } catch {
            el.focus();
          }
        }}
        className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-muted transition hover:bg-paper hover:text-ink"
      >
        <CalendarIcon className="h-4 w-4" />
        <span className="truncate">{formatLongDate(value)}</span>
      </button>
      <input
        ref={input}
        type="date"
        value={value}
        required
        onChange={(e) => e.target.value && onChange(e.target.value)}
        tabIndex={-1}
        aria-label="Entry date"
        className="pointer-events-none absolute inset-0 opacity-0"
      />
    </div>
  );
}

/** Moves the entry to another journal. An entry lives in exactly one. */
function JournalPicker({
  entryId,
  journalId,
  journals,
  className = "",
}: {
  entryId: string;
  journalId: string;
  journals: { id: string; name: string }[];
  className?: string;
}) {
  const [value, setValue] = useState(journalId);
  const [pending, startTransition] = useTransition();
  useEffect(() => setValue(journalId), [journalId]);

  return (
    <label
      className={`relative min-w-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-muted transition focus-within:bg-canvas/60 hover:bg-canvas/60 hover:text-ink ${pending ? "opacity-60" : ""} ${className}`}
    >
      <span className="max-w-[12rem] truncate">{journals.find((j) => j.id === value)?.name}</span>
      <ChevronDownIcon className="h-3.5 w-3.5" />
      <select
        value={value}
        disabled={pending}
        aria-label="Journal"
        title="Move to another journal"
        onChange={(e) => {
          const next = e.target.value;
          const previous = value;
          setValue(next);
          startTransition(async () => {
            const { ok } = await moveEntryAction(entryId, next);
            if (!ok) setValue(previous);
          });
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {journals.map((j) => (
          <option key={j.id} value={j.id}>
            {j.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function SaveIndicator({ status, savedAt }: { status: SaveStatus; savedAt: Date | null }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  const text = {
    saved: savedAt ? `Saved ${relative(savedAt)}` : "Saved",
    pending: "Editing…",
    saving: "Saving…",
    error: "Offline — retrying",
  }[status];

  return (
    <span
      aria-live="polite"
      className={`flex items-center gap-1.5 px-2 text-xs ${status === "error" ? "text-accent" : "text-muted"}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${status === "saved" ? "bg-muted/60" : status === "error" ? "bg-accent" : "animate-pulse bg-accent"}`}
      />
      {text}
    </span>
  );
}

function relative(date: Date): string {
  const s = Math.round((Date.now() - date.getTime()) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return `at ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

function DeleteButton({ entryId }: { entryId: string }) {
  const [armed, setArmed] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  if (armed) {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => deleteEntryAction(entryId))}
        className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Deleting…" : "Delete entry?"}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setArmed(true)}
      title="Delete entry"
      aria-label="Delete entry"
      className="rounded-lg p-2 text-muted transition hover:bg-paper hover:text-ink"
    >
      <TrashIcon className="h-[18px] w-[18px]" />
    </button>
  );
}
