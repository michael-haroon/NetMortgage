"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export default function NavAuthControls({ user }: { user: User | null }) {
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  if (!user) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexShrink: 0 }}>
        <Link href="/sign-in" className="nav-link">
          Sign In
        </Link>
        <Link
          href="/sign-up"
          className="btn-primary"
          style={{ padding: "0.375rem 0.875rem", fontSize: "0.8125rem", fontWeight: 600, borderRadius: "6px", textDecoration: "none" }}
        >
          Sign Up
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexShrink: 0 }}>
      <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>{user.email}</span>
      <Link
        href="/profile"
        className="btn-ghost"
        style={{ padding: "0.375rem 0.875rem", fontSize: "0.8125rem", textDecoration: "none" }}
      >
        Profile
      </Link>
      <button
        onClick={signOut}
        className="btn-ghost"
        style={{ padding: "0.375rem 0.875rem", fontSize: "0.8125rem", cursor: "pointer" }}
      >
        Sign Out
      </button>
    </div>
  );
}
