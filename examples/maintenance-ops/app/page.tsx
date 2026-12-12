import { redirect } from "next/navigation";
import { getSession } from "@/lib/view/tenant";

export default async function Home() {
  const { user } = await getSession();
  redirect(user ? "/work-orders" : "/signin");
}
