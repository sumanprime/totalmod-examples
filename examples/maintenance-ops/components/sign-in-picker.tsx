"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface Choice {
  id: string;
  name: string;
  role: string;
}

export function SignInPicker({ users }: { users: Choice[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function signIn(userId: string) {
    setBusy(userId);
    setError(null);
    const response = await fetch("/api/v1/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      setError(body?.error?.message ?? "Could not sign in.");
      setBusy(null);
      return;
    }
    router.push("/work-orders");
    router.refresh();
  }

  return (
    <>
      <ul className="users">
        {users.map((user) => (
          <li key={user.id}>
            <button
              type="button"
              className="secondary"
              disabled={busy !== null}
              onClick={() => signIn(user.id)}
            >
              {user.name} <span className="muted">· {user.role}</span>
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
