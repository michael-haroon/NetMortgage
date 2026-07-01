"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

const CALC_ITEMS = [
  { href: "/calculator/NetMortgage", label: "Net Mortgage Calculator" },
  { href: "/calculator/Refinance", label: "Refinance Calculator" },
];

const ARTICLE_ITEMS = [
  { href: "/articles/net-mortgage-payment-explained", label: "Net Mortgage Payment Explained" },
  { href: "/faq", label: "Calculator FAQ" },
];

const NAV_LINKS = [
  { href: "/about",    label: "About" },
  { href: "/contact",  label: "Contact" },
  { href: "/privacy",  label: "Privacy" },
];

export default function NavBar() {
  const router   = useRouter();
  const pathname = usePathname();
  const [calcOpen, setCalcOpen] = useState(false);
  const [articlesOpen, setArticlesOpen] = useState(false);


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
          Fin<span style={{ color: "var(--accent)" }}>VISTA</span>
        </span>
      </Link>

      {/* Desktop links */}
      <nav className="nav-desktop-row" style={{ display: "flex", gap: "1.75rem", alignItems: "center", flexShrink: 0 }}>
        {/* Calculators dropdown */}
        <div
          style={{ position: "relative" }}
          onMouseEnter={() => setCalcOpen(true)}
          onMouseLeave={() => setCalcOpen(false)}
        >
          <button
            className="nav-link"
            style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", alignItems: "center", gap: "0.3rem" }}
            onClick={() => setCalcOpen(v => !v)}
          >
            Calculators
            <svg width="10" height="6" viewBox="0 0 10 6" fill="none" style={{ marginTop: "1px", transition: "transform 0.15s", transform: calcOpen ? "rotate(180deg)" : "none" }}>
              <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>

          {calcOpen && (
            <div style={{
              position: "absolute",
              top: "100%",
              left: "50%",
              transform: "translateX(-50%)",
              paddingTop: "0.5rem",
              minWidth: "280px",
              zIndex: 50,
            }}>
              <div style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-strong)",
                borderRadius: "0.5rem",
                padding: "0.375rem",
                boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
              }}>
                {CALC_ITEMS.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setCalcOpen(false)}
                    style={{
                      display: "block",
                      padding: "0.5rem 0.75rem",
                      fontSize: "0.8125rem",
                      fontWeight: 500,
                      color: "var(--text-secondary)",
                      textDecoration: "none",
                      borderRadius: "0.375rem",
                      transition: "background 0.12s, color 0.12s",
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLAnchorElement).style.background = "var(--bg-card-2)";
                      (e.currentTarget as HTMLAnchorElement).style.color = "var(--text-primary)";
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                      (e.currentTarget as HTMLAnchorElement).style.color = "var(--text-secondary)";
                    }}
                  >
                    {label}
                  </Link>
                ))}
                <div style={{ borderTop: "1px solid var(--border)", margin: "0.25rem 0" }} />
                <Link
                  href="/calculator"
                  onClick={() => setCalcOpen(false)}
                  style={{
                    display: "block",
                    padding: "0.5rem 0.75rem",
                    fontSize: "0.75rem",
                    fontWeight: 500,
                    color: "var(--accent)",
                    textDecoration: "none",
                    borderRadius: "0.375rem",
                  }}
                >
                  View all calculators →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Articles dropdown */}
        <div
          style={{ position: "relative" }}
          onMouseEnter={() => setArticlesOpen(true)}
          onMouseLeave={() => setArticlesOpen(false)}
        >
          <button
            className="nav-link"
            style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", alignItems: "center", gap: "0.3rem" }}
            onClick={() => setArticlesOpen(v => !v)}
          >
            Articles
            <svg width="10" height="6" viewBox="0 0 10 6" fill="none" style={{ marginTop: "1px", transition: "transform 0.15s", transform: articlesOpen ? "rotate(180deg)" : "none" }}>
              <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>

          {articlesOpen && (
            <div style={{
              position: "absolute",
              top: "100%",
              left: "50%",
              transform: "translateX(-50%)",
              paddingTop: "0.5rem",
              minWidth: "280px",
              zIndex: 50,
            }}>
              <div style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-strong)",
                borderRadius: "0.5rem",
                padding: "0.375rem",
                boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
              }}>
                {ARTICLE_ITEMS.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setArticlesOpen(false)}
                    style={{
                      display: "block",
                      padding: "0.5rem 0.75rem",
                      fontSize: "0.8125rem",
                      fontWeight: 500,
                      color: "var(--text-secondary)",
                      textDecoration: "none",
                      borderRadius: "0.375rem",
                      transition: "background 0.12s, color 0.12s",
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLAnchorElement).style.background = "var(--bg-card-2)";
                      (e.currentTarget as HTMLAnchorElement).style.color = "var(--text-primary)";
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                      (e.currentTarget as HTMLAnchorElement).style.color = "var(--text-secondary)";
                    }}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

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
        <optgroup label="Calculators">
          <option value="/calculator">View all calculators</option>
          {CALC_ITEMS.map(({ href, label }) => (
            <option key={href} value={href}>{label}</option>
          ))}
        </optgroup>
        <optgroup label="Articles">
          {ARTICLE_ITEMS.map(({ href, label }) => (
            <option key={href} value={href}>{label}</option>
          ))}
        </optgroup>
        {NAV_LINKS.map(({ href, label }) => (
          <option key={href} value={href}>{label}</option>
        ))}
      </select>
    </div>
  );
}
