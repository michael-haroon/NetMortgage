import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Net Mortgage Payment Calculators — FinVISTA",
  description: "Choose the calculator that matches your homeownership situation.",
};

const CALCULATORS = [
  {
    href: "/calculator/NetMortgage/firstHome",
    title: "First Home Prospective Buyer",
    description:
      "Use this calculator if you currently do not own a home and are looking to buy your first (or only) home. Calculator estimates your income tax savings realized by buying the new home.",
  },
  {
    href: "/calculator/NetMortgage/secondHome",
    title: "Second Home Prospective Buyer",
    description:
      "Use this calculator if you already own a home and are looking to buy a second home while keeping your current home. Calculator estimates your income tax savings realized by buying the second home.",
  },
  {
    href: "/calculator/NetMortgage/current",
    title: "Current Homeowner Not Planning to Buy",
    description:
      "Use this calculator if you already own one or two homes and want to estimate income tax savings realized by owning this/these home(s).",
  },
];

export default function NetMortgageHubPage() {
  return (
    <div style={{ maxWidth: "860px", margin: "0 auto", padding: "4rem 1.5rem" }}>

      <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "2rem" }}>
        <Link href="/calculator" style={{ color: "var(--text-muted)", textDecoration: "none" }}>Calculators</Link>
        <span style={{ margin: "0 0.5rem" }}>›</span>
        <span style={{ color: "var(--text-secondary)" }}>Net Mortgage Payment</span>
      </p>

      <section style={{ marginBottom: "3.5rem" }}>
        <p style={{
          fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.12em",
          textTransform: "uppercase", color: "var(--accent)", marginBottom: "0.75rem",
        }}>Net Mortgage Payment</p>
        <h1 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "2.5rem", fontWeight: 500, color: "var(--text-primary)",
          lineHeight: 1.18, marginBottom: "0.5rem",
        }}>Net Mortgage Payment Calculators</h1>
        <p style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontWeight: 400, fontSize: "1.6rem", fontStyle: "italic",
          color: "var(--accent)", letterSpacing: "0.02em",
          marginBottom: "0.875rem", opacity: 0.85,
        }}>with federal and state tax savings</p>
        <p style={{
          fontSize: "0.9375rem", color: "var(--text-secondary)",
          lineHeight: 1.75, maxWidth: "540px",
        }}>
          Select the calculator that matches your situation. Each one accounts for federal and state
          tax deductions specific to your homeownership scenario.
        </p>
      </section>

      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {CALCULATORS.map(({ href, title, description }) => (
          <Link key={href} href={href} className="calc-card">
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "1.375rem", fontWeight: 500, color: "var(--text-primary)",
                marginBottom: "0.5rem", lineHeight: 1.25,
              }}>{title}</h2>
              <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.7 }}>{description}</p>
            </div>
            <span style={{ fontSize: "1.25rem", color: "var(--accent)", flexShrink: 0, alignSelf: "center" }}>→</span>
          </Link>
        ))}
      </div>

    </div>
  );
}
