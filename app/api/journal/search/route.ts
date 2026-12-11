import { NextResponse, type NextRequest } from "next/server";
import { listEntries } from "@/app/journal/_lib/entries";
import { excerpt } from "@/app/journal/_lib/markdown";
import { getCurrentUser } from "@/app/journal/_lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 200);
  const journal = request.nextUrl.searchParams.get("journal");
  const journalId = journal && UUID.test(journal) ? journal : undefined; // else search every journal
  const rows = await listEntries(user.id, journalId, q);
  return NextResponse.json(
    rows.map((r) => ({ id: r.id, journalId: r.journalId, title: r.title, entryDate: r.entryDate, preview: excerpt(r.preview) })),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
