import { redirect } from "next/navigation";
import { getCurrentUser } from "@/app/journal/_lib/session";

export default async function Home() {
  redirect((await getCurrentUser()) ? "/journal/entries" : "/journal/sign-in");
}
