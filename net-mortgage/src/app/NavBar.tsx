"use client";

import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

const NAV_LINKS = [
  { href: "/calculator",   label: "Calculators" },
  { href: "/methodology",  label: "Methodology" },
  { href: "/about",        label: "About" },
  { href: "/contact",      label: "Contact" },
];

export default function NavBar() {
  const router   = useRouter();
  const pathname = usePathname();

  return (
    <div style={{
      maxWidth: "1120px",
      margin: "0 auto",
      padding: "0 1.5rem",
      height: "3.5rem",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "1rem",
    }}>
      <Link href="/" style={{ textDecoration: "none", flexShrink: 0 }}>
        <span style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "clamp(1rem, 4vw, 1.375rem)",
          fontWeight: 600,
          color: "var(--text-primary)",
          letterSpacing: "0.01em",
          whiteSpace: "nowrap",
        }}>
          Net<span style={{ color: "var(--accent)" }}>Mortgage</span>
        </span>
      </Link>

      {/* Desktop links */}
      <nav className="nav-desktop-row" style={{ display: "flex", gap: "1.75rem", alignItems: "center", flexShrink: 0 }}>
        {NAV_LINKS.map(({ href, label }) => (
          <Link key={href} href={href} className="nav-link">{label}</Link>
        ))}
      </nav>

      {/* Mobile select */}
      <select
        className="nav-mobile-select"
        value={pathname ?? ""}
        onChange={e => router.push(e.target.value)}
        aria-label="Navigation"
      >
        <option value="" disabled>Navigate…</option>
        {NAV_LINKS.map(({ href, label }) => (
          <option key={href} value={href}>{label}</option>
        ))}
      </select>
    </div>
  );
}
