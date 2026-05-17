import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "My Financial Sidekick — True Cost of Homeownership",
  description:
    "Calculate your true net monthly housing cost after federal and state tax savings — mortgage interest, property tax, and PMI deductions included.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased">
        <header style={{
          borderBottom: "1px solid var(--border)",
          position: "sticky",
          top: 0,
          zIndex: 40,
          backdropFilter: "blur(12px)",
          backgroundColor: "rgba(12,14,20,0.88)",
        }}>
          <div style={{
            maxWidth: "1120px",
            margin: "0 auto",
            padding: "0 1.5rem",
            height: "3.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}>
            <Link href="/" style={{ textDecoration: "none" }}>
              <span style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "1.375rem",
                fontWeight: 600,
                color: "var(--text-primary)",
                letterSpacing: "0.01em",
              }}>
                My Financial <span style={{ color: "var(--accent)" }}>Sidekick</span>
              </span>
            </Link>

            <nav style={{ display: "flex", gap: "1.75rem", alignItems: "center" }}>
              <Link href="/calculator" className="nav-link">Calculator</Link>
              <Link href="/about" className="nav-link">About</Link>
              <Link href="/contact" className="nav-link">Contact</Link>
              <Link href="/privacy" className="nav-link">Privacy</Link>
            </nav>
          </div>
        </header>

        <main style={{ flex: 1 }}>{children}</main>

        <footer style={{
          borderTop: "1px solid var(--border)",
          paddingTop: "3rem",
          paddingBottom: "3rem",
        }}>
          <div style={{
            maxWidth: "1120px",
            margin: "0 auto",
            padding: "0 1.5rem",
          }}>
            <div style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "2rem",
              marginBottom: "2rem",
            }}>
              <div>
                <span style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: "1.25rem",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                }}>
                  My Financial <span style={{ color: "var(--accent)" }}>Sidekick</span>
                </span>
                <p style={{
                  fontSize: "0.8125rem",
                  color: "var(--text-muted)",
                  marginTop: "0.5rem",
                  maxWidth: "280px",
                  lineHeight: 1.65,
                }}>
                  Real housing costs, tax-adjusted. Built for first-time buyers navigating complex tax rules.
                </p>
              </div>
              <div style={{ display: "flex", gap: "3rem" }}>
                <div>
                  <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>Tools</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <Link href="/calculator" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", textDecoration: "none" }}>Mortgage Calculator</Link>
                  </div>
                </div>
                <div>
                  <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>Company</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <Link href="/about" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", textDecoration: "none" }}>About</Link>
                    <Link href="/contact" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", textDecoration: "none" }}>Contact</Link>
                  </div>
                </div>
                <div>
                  <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>Legal</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <Link href="/privacy" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", textDecoration: "none" }}>Privacy Policy</Link>
                    <Link href="/terms" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", textDecoration: "none" }}>Terms of Use</Link>
                  </div>
                </div>
              </div>
            </div>
            <div style={{
              paddingTop: "1.5rem",
              borderTop: "1px solid var(--border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.75rem",
            }}>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                &copy; {new Date().getFullYear()} My Financial Sidekick. For informational purposes only — not tax advice.
              </span>
              <Link href="/about" style={{ fontSize: "0.75rem", color: "var(--text-muted)", textDecoration: "none" }}>About</Link>
              <Link href="/contact" style={{ fontSize: "0.75rem", color: "var(--text-muted)", textDecoration: "none" }}>Contact</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
