"use client";
import { useState } from "react";
import Link from "next/link";

const COOKIE_KEY = "gfs_consent";

function hasConsent(): boolean {
  if (typeof document === "undefined") return true;
  return !!document.cookie.split("; ").find((r) => r.startsWith(COOKIE_KEY + "="));
}

export default function CookieBanner() {
  const [visible, setVisible] = useState(() => !hasConsent());

  function accept() {
    const maxAge = 60 * 60 * 24 * 365;
    document.cookie = `${COOKIE_KEY}=accepted; path=/; max-age=${maxAge}; SameSite=Lax`;
    setVisible(false);
  }

  function decline() {
    const maxAge = 60 * 60 * 24 * 365;
    document.cookie = `${COOKIE_KEY}=declined; path=/; max-age=${maxAge}; SameSite=Lax`;
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 bg-gray-900 text-white px-4 py-3 shadow-lg">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <p className="text-xs text-gray-300 flex-1">
          We use cookies and collect anonymous usage data (IP, browser, calculator
          inputs) to improve our service and for lead-generation purposes. Data may
          be shared with financial partners.{" "}
          <Link href="/privacy" className="underline text-blue-300 hover:text-blue-200">
            Privacy Policy
          </Link>{" "}
          &middot;{" "}
          <Link href="/terms" className="underline text-blue-300 hover:text-blue-200">
            Terms
          </Link>
        </p>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={accept}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded text-xs font-semibold"
          >
            Accept
          </button>
          <button
            onClick={decline}
            className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-xs"
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}
