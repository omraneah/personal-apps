import { strToU8, zipSync } from "fflate";
import { allEntries, listJournals } from "@/app/journal/_lib/entries";
import { getCurrentUser } from "@/app/journal/_lib/session";

// Full export of the signed-in user's journal: one Markdown file per entry
// (with front matter) plus a JSON dump. Portable into any notes tool.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const [rows, journals] = await Promise.all([allEntries(user.id), listJournals(user.id)]);
  const files: Record<string, Uint8Array> = {};
  const used = new Set<string>();

  // One folder per journal, named after it (deduplicated: two journals may share a slug).
  const folders = new Map<string, string>();
  const journalNames = new Map(journals.map((j) => [j.id, j.name]));
  for (const j of journals) {
    const base = slug(j.name) || "journal";
    let folder = base;
    for (let n = 2; [...folders.values()].includes(folder); n++) folder = `${base}-${n}`;
    folders.set(j.id, folder);
  }

  for (const e of rows) {
    const folder = folders.get(e.journalId) ?? "journal";
    const base = `${folder}/${e.entryDate}-${slug(e.title) || "untitled"}`;
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base}-${n}`;
    used.add(name);

    const frontMatter = [
      "---",
      `title: ${JSON.stringify(e.title)}`,
      `journal: ${JSON.stringify(journalNames.get(e.journalId) ?? "")}`,
      `date: ${e.entryDate}`,
      `created: ${e.createdAt.toISOString()}`,
      `updated: ${e.updatedAt.toISOString()}`,
      "---",
      "",
    ].join("\n");
    files[`entries/${name}.md`] = strToU8(`${frontMatter}${e.body}\n`);
  }

  files["entries.json"] = strToU8(
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        account: user.email,
        journals: journals.map((j) => ({ id: j.id, name: j.name, isDefault: j.isDefault })),
        entries: rows.map((e) => ({
          id: e.id,
          journalId: e.journalId,
          journal: journalNames.get(e.journalId) ?? "",
          title: e.title,
          date: e.entryDate,
          body: e.body,
          createdAt: e.createdAt.toISOString(),
          updatedAt: e.updatedAt.toISOString(),
        })),
      },
      null,
      2,
    ),
  );

  const today = new Date().toISOString().slice(0, 10);
  return new Response(Buffer.from(zipSync(files)), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="journal-export-${today}.zip"`,
      "Cache-Control": "private, no-store",
    },
  });
}

function slug(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
