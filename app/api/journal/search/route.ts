import { NextResponse, type NextRequest } from "next/server";
import { listEntries } from "@/app/journal/_lib/entries";
import { excerpt } from "@/app/journal/_lib/markdown";
import { getCurrentUser } from "@/app/journal/_lib/session";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 200);
  const rows = await listEntries(user.id, q);
  return NextResponse.json(
    rows.map((r) => ({ id: r.id, title: r.title, entryDate: r.entryDate, preview: excerpt(r.preview) })),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
