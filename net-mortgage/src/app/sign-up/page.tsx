"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

function EyeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function FormField({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
      <label
        htmlFor={id}
        style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-secondary)" }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

export default function SignUpPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback`;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectTo },
    });

    if (!error && data.user?.identities?.length === 0) {
      // Email already exists but unconfirmed — resend the confirmation
      await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: redirectTo },
      });
    }

    setLoading(false);
    if (error) {
      if (error.message.toLowerCase().includes("already registered")) {
        setError("This email is already confirmed. Try signing in instead.");
      } else {
        setError(error.message);
      }
      return;
    }
    setConfirmed(true);
  }

  return (
    <div style={{ maxWidth: "420px", margin: "6rem auto", padding: "0 1.5rem" }}>
      <div
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          borderRadius: "12px",
          padding: "2rem",
        }}
      >
        {confirmed ? (
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                background: "var(--green-dim)",
                border: "1px solid rgba(82,201,138,0.2)",
                borderRadius: "10px",
                padding: "1.5rem",
                marginBottom: "1.25rem",
              }}
            >
              <p
                style={{
                  fontSize: "1rem",
                  fontWeight: 600,
                  color: "var(--green)",
                  marginBottom: "0.5rem",
                }}
              >
                Check your inbox
              </p>
              <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.65 }}>
                We sent a confirmation link to{" "}
                <strong style={{ color: "var(--text-primary)" }}>{email}</strong>.
                Click it to activate your account.
              </p>
            </div>
            <p
              style={{
                fontSize: "0.78rem",
                color: "var(--text-muted)",
                lineHeight: 1.6,
                padding: "0.75rem 1rem",
                background: "rgba(255,255,255,0.03)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
              }}
            >
              The email comes from{" "}
              <strong style={{ color: "var(--text-secondary)" }}>Supabase</strong> — our
              authentication provider — on behalf of FinVISTA. The sender address is{" "}
              <strong style={{ color: "var(--text-secondary)" }}>noreply@mail.supabase.io</strong>.
              Check your spam folder if you don&apos;t see it within a minute.
            </p>
          </div>
        ) : (
          <>
            <p
              style={{
                fontSize: "0.72rem",
                fontWeight: 600,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--accent)",
                marginBottom: "0.5rem",
              }}
            >
              Get started
            </p>
            <h1
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "1.875rem",
                fontWeight: 500,
                color: "var(--text-primary)",
                marginBottom: "1.75rem",
              }}
            >
              Create Account
            </h1>

            {error && (
              <p
                style={{
                  fontSize: "0.875rem",
                  color: "var(--red)",
                  background: "var(--red-dim)",
                  border: "1px solid rgba(224,112,112,0.2)",
                  borderRadius: "8px",
                  padding: "0.75rem 1rem",
                  marginBottom: "1.25rem",
                }}
              >
                {error}
              </p>
            )}

            <form
              onSubmit={handleSubmit}
              style={{ display: "flex", flexDirection: "column", gap: "1.125rem" }}
            >
              <FormField id="email" label="Email">
                <input
                  id="email"
                  type="email"
                  required
                  className="dark-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </FormField>

              <FormField id="password" label="Password">
                <div className="password-field">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="dark-input"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="password-field__toggle"
                  >
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
              </FormField>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
                style={{
                  width: "100%",
                  textAlign: "center",
                  border: "none",
                  cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.6 : 1,
                  marginTop: "0.25rem",
                }}
              >
                {loading ? "Creating account…" : "Create Account"}
              </button>
            </form>

            <p
              style={{
                marginTop: "1.25rem",
                fontSize: "0.8125rem",
                color: "var(--text-muted)",
                textAlign: "center",
              }}
            >
              Already have an account?{" "}
              <Link href="/sign-in" style={{ color: "var(--accent)", textDecoration: "none" }}>
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
