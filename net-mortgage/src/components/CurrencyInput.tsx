"use client";
import { useState, useRef } from "react";

interface Props {
  id: string;
  name: string;
  value: number | null;
  onChange: (val: number | null) => void;
  placeholder?: string;
  required?: boolean;
}

export default function CurrencyInput({
  id,
  name,
  value,
  onChange,
  placeholder = "0.00",
  required = false,
}: Props) {
  const [display, setDisplay] = useState(
    value !== null
      ? value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : ""
  );
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/[^0-9.]/g, "");
    const parts = raw.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    if (parts.length > 2) parts.splice(2);
    if (parts[1]) parts[1] = parts[1].slice(0, 2);
    setDisplay(parts.join("."));
    const numeric = raw === "" ? null : parseFloat(raw);
    onChange(isNaN(numeric as number) ? null : numeric);
  }

  return (
    <div className="currency-wrapper">
      <span className="currency-symbol">$</span>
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
        className="currency-input"
      />
    </div>
  );
}
