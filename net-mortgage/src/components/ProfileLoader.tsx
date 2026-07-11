"use client";

import { useState, useTransition } from "react";
import { saveProfile, loadProfile } from "@/lib/supabase/profile-actions";
import type { TaxInputs, LoanInputs } from "@/types";

interface Props {
  tax: TaxInputs;
  loan: LoanInputs;
  patchTax: (p: Partial<TaxInputs>) => void;
  patchLoan: (p: Partial<LoanInputs>) => void;
}

type Status = "idle" | "saving" | "loading" | "ok" | "error";

export default function ProfileLoader({ tax, loan, patchTax, patchLoan }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function clearMessage() {
    setTimeout(() => setMessage(null), 3000);
  }

  function handleLoad() {
    startTransition(async () => {
      setStatus("loading");
      const profile = await loadProfile();
      if (!profile) {
        setStatus("error");
        setMessage("No saved profile found. Save your data first.");
        clearMessage();
        return;
      }
      patchTax(profile.tax);
      patchLoan(profile.loan);
      setStatus("ok");
      setMessage("Profile loaded.");
      clearMessage();
    });
  }

  function handleSave() {
    startTransition(async () => {
      setStatus("saving");
      const result = await saveProfile(tax, loan);
      setStatus(result.ok ? "ok" : "error");
      setMessage(result.ok ? "Profile saved." : (result.error ?? "Failed to save."));
      clearMessage();
    });
  }

  const ghostBtn: React.CSSProperties = {
    padding: "0.375rem 0.875rem",
    fontSize: "0.8125rem",
    fontWeight: 500,
    cursor: isPending ? "not-allowed" : "pointer",
    opacity: isPending ? 0.6 : 1,
    border: "1px solid var(--border-strong)",
    background: "none",
    color: "var(--text-secondary)",
    borderRadius: "6px",
    transition: "border-color 0.15s, color 0.15s",
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        flexWrap: "wrap",
        marginBottom: "0.875rem",
        paddingBottom: "0.875rem",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <button
        type="button"
        style={ghostBtn}
        onClick={handleLoad}
        disabled={isPending}
      >
        {status === "loading" ? "Loading…" : "Use profile info"}
      </button>
      <button
        type="button"
        style={ghostBtn}
        onClick={handleSave}
        disabled={isPending}
      >
        {status === "saving" ? "Saving…" : "Save to profile"}
      </button>
      {message && (
        <span
          style={{
            fontSize: "0.75rem",
            color: status === "error" ? "var(--red)" : "var(--green)",
          }}
        >
          {message}
        </span>
      )}
    </div>
  );
}
