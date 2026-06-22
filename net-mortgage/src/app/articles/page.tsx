import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Articles — FinVISTA",
  description: "Plain-language articles on mortgages, taxes, and personal finance for everyday individuals.",
};

const ARTICLES = [
  {
    href: "/articles/net-mortgage-payment-explained",
    title: "Net Mortgage Payment: What Is It and Why Is It Useful?",
    description:
      "Learn what Net Mortgage Payment means, why it gives a more accurate picture of home ownership cost, and how FinVISTA calculators compute it after federal and state tax savings.",
    tag: "Mortgage",
  },
];

export default function ArticlesPage() {
  return (
    <div style={{ maxWidth: "860px", margin: "0 auto", padding: "4rem 1.5rem" }}>

      <section style={{ marginBottom: "3rem" }}>
        <p style={{
          fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.12em",
          textTransform: "uppercase", color: "var(--accent)", marginBottom: "0.75rem",
        }}>Educational Articles</p>
        <h1 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "2.5rem", fontWeight: 500, color: "var(--text-primary)",
          lineHeight: 1.18, marginBottom: "0.75rem",
        }}>Articles</h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--text-secondary)", maxWidth: "520px", lineHeight: 1.75 }}>
          Plain-language explanations of financial and tax topics — written for everyday individuals, not finance professionals.
        </p>
      </section>

      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {ARTICLES.map(({ href, title, description, tag }) => (
          <Link
            key={href}
            href={href}
            style={{ textDecoration: "none" }}
          >
            <div style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              padding: "1.5rem",
              transition: "border-color 0.15s",
            }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-accent)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "0.625rem" }}>
                <span style={{
                  fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.08em",
                  textTransform: "uppercase", background: "var(--accent-dim)",
                  border: "1px solid var(--border-accent)", color: "var(--accent)",
                  padding: "0.2rem 0.5rem", borderRadius: "4px",
                }}>{tag}</span>
              </div>
              <h2 style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "1.375rem", fontWeight: 600, color: "var(--text-primary)",
                marginBottom: "0.5rem", lineHeight: 1.3,
              }}>{title}</h2>
              <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.7 }}>
                {description}
              </p>
              <p style={{ fontSize: "0.8125rem", color: "var(--accent)", marginTop: "0.875rem", fontWeight: 500 }}>
                Read article &rarr;
              </p>
            </div>
          </Link>
        ))}
      </div>

    </div>
  );
}
