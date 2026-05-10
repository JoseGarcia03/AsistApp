import { redirect } from "next/navigation";
import { getActor } from "@/lib/helpers/require-session";

export default async function Home() {
  const actor = await getActor();
  redirect(actor ? "/dashboard" : "/login");
}
