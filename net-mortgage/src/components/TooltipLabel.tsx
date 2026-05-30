"use client";
import { useState } from "react";

interface Props {
  label: string;
  tip: string;
  htmlFor?: string;
  required?: boolean;
}

export default function TooltipLabel({ label, tip, htmlFor, required }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ marginBottom: "0.375rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
        <label
          htmlFor={htmlFor}
          style={{
            fontSize: "0.8125rem",
            fontWeight: 500,
            color: "var(--text-secondary)",
            cursor: htmlFor ? "pointer" : "default",
          }}
        >
          {label}
          {required && <span style={{ color: "var(--accent)", marginLeft: "0.1875rem" }}>*</span>}
        </label>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="tooltip-btn"
          aria-label="More info"
        >
          ?
        </button>
      </div>
      {open && (
        <p className="tooltip-body">{tip}</p>
      )}
    </div>
  );
}
