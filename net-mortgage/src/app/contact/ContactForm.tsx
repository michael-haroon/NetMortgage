"use client";

import { useActionState } from "react";
import { sendContactMessage } from "./actions";

type FormState = { ok: boolean; error: string | undefined };
const initialState: FormState = { ok: false, error: undefined };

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

export default function ContactForm() {
  const [state, formAction, pending] = useActionState(
    async (_prev: FormState, formData: FormData): Promise<FormState> => sendContactMessage(formData),
    initialState
  );

  if (state.ok) {
    return (
      <div style={{
        background: "var(--green-dim)",
        border: "1px solid rgba(82,201,138,0.2)",
        borderRadius: "10px",
        padding: "1.5rem",
        textAlign: "center",
      }}>
        <p style={{ fontSize: "0.9375rem", color: "var(--green)", fontWeight: 500 }}>
          Message sent &mdash; we&apos;ll get back to you soon.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: "1.125rem" }}>
      {state.error && (
        <p style={{
          fontSize: "0.875rem",
          color: "var(--red)",
          background: "var(--red-dim)",
          border: "1px solid rgba(224,112,112,0.2)",
          borderRadius: "8px",
          padding: "0.75rem 1rem",
        }}>
          {state.error}
        </p>
      )}

      <FormField id="name" label="Name">
        <input
          id="name"
          name="name"
          type="text"
          required
          className="dark-input"
          placeholder="Your name"
        />
      </FormField>

      <FormField id="email" label="Email">
        <input
          id="email"
          name="email"
          type="email"
          required
          className="dark-input"
          placeholder="you@example.com"
        />
      </FormField>

      <FormField id="message" label="Message">
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          className="dark-input"
          placeholder="What's on your mind?"
          style={{ resize: "vertical" }}
        />
      </FormField>

      <button
        type="submit"
        disabled={pending}
        className="btn-primary"
        style={{
          width: "100%",
          textAlign: "center",
          opacity: pending ? 0.6 : 1,
          cursor: pending ? "not-allowed" : "pointer",
          border: "none",
        }}
      >
        {pending ? "Sending…" : "Send Message"}
      </button>
    </form>
  );
}
