"use client";

import { useState, useTransition } from "react";
import { saveOwnedHomesProfile, loadProfile } from "@/lib/supabase/profile-actions";
import type { TaxInputs, OwnedHomeInputs, OwnedLoanInputs } from "@/types";

interface Props {
  tax: TaxInputs;
  patchTax: (p: Partial<TaxInputs>) => void;
  home1: OwnedHomeInputs;
  patchHome1: (p: Partial<OwnedHomeInputs>) => void;
  loan1: OwnedLoanInputs;
  patchLoan1: (p: Partial<OwnedLoanInputs>) => void;
  home2: OwnedHomeInputs;
  patchHome2: (p: Partial<OwnedHomeInputs>) => void;
  loan2: OwnedLoanInputs;
  patchLoan2: (p: Partial<OwnedLoanInputs>) => void;
}

type Status = "idle" | "saving" | "loading" | "ok" | "error";

export default function OwnedProfileLoader({
  tax,
  patchTax,
  home1,
  patchHome1,
  loan1,
  patchLoan1,
  home2,
  patchHome2,
  loan2,
  patchLoan2,
}: Props) {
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
      patchHome1(profile.home1);
      patchLoan1(profile.loan1);
      patchHome2(profile.home2);
      patchLoan2(profile.loan2);
      setStatus("ok");
      setMessage("Profile loaded.");
      clearMessage();
    });
  }

  function handleSave() {
    startTransition(async () => {
      setStatus("saving");
      const result = await saveOwnedHomesProfile(tax, home1, loan1, home2, loan2);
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
      <button type="button" style={ghostBtn} onClick={handleLoad} disabled={isPending}>
        {status === "loading" ? "Loading…" : "Use profile info"}
      </button>
      <button type="button" style={ghostBtn} onClick={handleSave} disabled={isPending}>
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
