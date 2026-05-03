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
    <div className="mb-1">
      <div className="flex items-center gap-1">
        <label htmlFor={htmlFor} className="text-sm font-semibold text-gray-700">
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="text-blue-500 text-xs font-bold leading-none w-4 h-4 flex items-center justify-center rounded-full border border-blue-400 hover:bg-blue-50"
          aria-label="More info"
        >
          ?
        </button>
      </div>
      {open && (
        <p className="mt-1 text-xs text-gray-500 bg-blue-50 border border-blue-100 rounded px-2 py-1">
          {tip}
        </p>
      )}
    </div>
  );
}
