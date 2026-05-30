"use client";
import { useState, useRef, useEffect } from "react";

interface Props {
  id: string;
  name: string;
  value: number | null;
  onChange: (val: number | null) => void;
  placeholder?: string;
  required?: boolean;
}

/** Dollar-formatted text input that stores a raw number in state. */
export default function CurrencyInput({
  id,
  name,
  value,
  onChange,
  placeholder = "0.00",
  required = false,
}: Props) {
  const [display, setDisplay] = useState(
    value !== null ? value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/[^0-9.]/g, "");
    const parts = raw.split(".");
    if (parts.length > 2) parts.splice(2);
    if (parts[1]) parts[1] = parts[1].slice(0, 2);
    const newDisplay = parts.join(".");
    setDisplay(newDisplay);
    const numeric = newDisplay === "" ? null : parseFloat(newDisplay);
    onChange(isNaN(numeric as number) ? null : numeric);
  }

  function handleFocus() {
    setFocused(true);
    if (value !== null) {
      // show raw numeric without commas for easier editing
      setDisplay((value as number).toFixed(2));
    }
  }

  function handleBlur() {
    setFocused(false);
    if (display === "") {
      setDisplay("");
      return;
    }
    const numeric = parseFloat(display.replace(/[^0-9.]/g, ""));
    if (!isNaN(numeric)) {
      setDisplay(numeric.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    } else {
      setDisplay("");
    }
  }

  // Keep local display in sync when parent updates the `value` prop,
  // but avoid clobbering while the user is actively editing.
  useEffect(() => {
    if (focused) return;
    setDisplay(value !== null ? value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "");
  }, [value, focused]);

  return (
    <div className="relative flex items-center">
      <span className="absolute left-3 text-gray-500 pointer-events-none select-none">$</span>
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="text"
        inputMode="decimal"
        required={required}
        placeholder={placeholder}
        value={display}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
      />
    </div>
  );
}
