import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Net Mortgage Payment Calculators — NetMortgage",
  description: "Choose the calculator that matches your homeownership situation.",
};

const CALCULATORS = [
  {
    href: "/calculator/NetMortgage-firstHome",
    title: "First Home Buyer",
    description:
      "Select this calculator if you currently do not own a home and are looking to buy a new home. Calculator estimates your income tax savings realized by buying the new home.",
  },
  {
    href: "/calculator/NetMortgage-secondHome",
    title: "Second Home Buyer",
    description:
      "Select this calculator if you already own a home and are looking to buy a second home (while keeping the first as a personal primary/second home). Calculator estimates your income tax savings realized by buying the second home.",
  },
  {
    href: "/calculator/NetMortgage-current",
    title: "Current Homeowner",
    description:
      "Select this calculator if you already own a home (or two) and want to estimate your income tax savings realized by owning the home(s).",
  },
];

export default function CalculatorsPage() {
  return (
    <div style={{ maxWidth: "860px", margin: "0 auto", padding: "4rem 1.5rem" }}>

      <section style={{ marginBottom: "3.5rem" }}>
        <p style={{
          fontSize: "0.72rem",
          fontWeight: 600,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--accent)",
          marginBottom: "0.75rem",
        }}>Tools</p>
        <h1 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "2.5rem",
          fontWeight: 500,
          color: "var(--text-primary)",
          lineHeight: 1.18,
          marginBottom: "0.5rem",
        }}>Net Mortgage Payment Calculators</h1>
        <p style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontWeight: 400,
          fontSize: "1.6rem",
          fontStyle: "italic",
          color: "var(--accent)",
          letterSpacing: "0.02em",
          marginBottom: "0.875rem",
          opacity: 0.85,
        }}>with federal and state tax savings</p>
        <p style={{
          fontSize: "0.9375rem",
          color: "var(--text-secondary)",
          lineHeight: 1.75,
          maxWidth: "540px",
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
                fontSize: "1.375rem",
                fontWeight: 500,
                color: "var(--text-primary)",
                marginBottom: "0.5rem",
                lineHeight: 1.25,
              }}>{title}</h2>
              <p style={{
                fontSize: "0.875rem",
                color: "var(--text-secondary)",
                lineHeight: 1.7,
              }}>{description}</p>
            </div>
            <span style={{
              fontSize: "1.25rem",
              color: "var(--accent)",
              flexShrink: 0,
              alignSelf: "center",
            }}>→</span>
          </Link>
        ))}
      </div>

    </div>
  );
}
