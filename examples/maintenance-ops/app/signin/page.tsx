import { redirect } from "next/navigation";
import { SignInPicker } from "@/components/sign-in-picker";
import { apiGet } from "@/lib/api/client";
import type { UserSummary } from "@/lib/api/types";
import { getSession, getTenant } from "@/lib/view/tenant";

export default async function SignIn() {
  const [{ user }, tenant, { items }] = await Promise.all([
    getSession(),
    getTenant(),
    apiGet<{ items: UserSummary[] }>("/users"),
  ]);
  if (user) redirect("/work-orders");

  return (
    <section className="card narrow">
      <h1>Sign in to {tenant.name}</h1>
      <p className="muted">Demo sign-in: pick who you are. Each person has a different role.</p>
      <SignInPicker
        users={items.map((u) => ({ id: u.id, name: u.name, role: tenant.labels.userRole[u.role] }))}
      />
    </section>
  );
}
