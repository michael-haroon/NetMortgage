import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Calculators — NetMortgage",
  description: "Choose the calculator that matches your homeownership situation.",
};

const CALCULATORS = [
  {
    href: "/calculator/NetMortgage-firstHome",
    tag: "First Home",
    title: "First-Time Buyer",
    description:
      "Buying your first (or only) home. Estimates Year 1 mortgage interest, SALT, and PMI deductions with full federal and state tax savings.",
  },
  {
    href: "/calculator/NetMortgage-current",
    tag: "Current Owner",
    title: "Current Homeowner",
    description:
      "Already own a home. Estimates deductions for your current property — interest, property tax, and PMI — across federal and state returns.",
  },
  {
    href: "/calculator/NetMortgage-secondHome",
    tag: "Second Home",
    title: "Second Home Buyer",
    description:
      "Buying a second property while keeping your first. Combines both mortgages to estimate your total deductible interest under the $750k cap.",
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
          marginBottom: "0.875rem",
        }}>Calculators</h1>
        <p style={{
          fontSize: "0.9375rem",
          color: "var(--text-secondary)",
          lineHeight: 1.75,
          maxWidth: "540px",
        }}>
          Select the calculator that matches your situation. Each one accounts for federal and state tax deductions
          specific to your homeownership scenario.
        </p>
      </section>

      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {CALCULATORS.map(({ href, tag, title, description }) => (
          <Link
            key={href}
            href={href}
            style={{ textDecoration: "none" }}
          >
            <div style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              padding: "1.5rem 1.75rem",
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "1.5rem",
              transition: "border-color 0.15s, background 0.15s",
            }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border-accent)";
                (e.currentTarget as HTMLDivElement).style.background = "var(--bg-card-2)";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)";
                (e.currentTarget as HTMLDivElement).style.background = "var(--bg-card)";
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  fontSize: "0.68rem",
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "var(--accent)",
                  marginBottom: "0.4rem",
                }}>{tag}</p>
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
            </div>
          </Link>
        ))}
      </div>

    </div>
  );
}
