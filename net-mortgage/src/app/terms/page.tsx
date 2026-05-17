import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Use — My Financial Sidekick" };

function ProseSection({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ maxWidth: "720px", margin: "0 auto", padding: "4rem 1.5rem" }}>
      {children}
    </div>
  );
}

function H1({ children }: { children: React.ReactNode }) {
  return (
    <h1 style={{
      fontFamily: "'Cormorant Garamond', Georgia, serif",
      fontSize: "2.5rem",
      fontWeight: 500,
      color: "var(--text-primary)",
      lineHeight: 1.18,
      marginBottom: "0.5rem",
    }}>{children}</h1>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{
      fontFamily: "'Cormorant Garamond', Georgia, serif",
      fontSize: "1.375rem",
      fontWeight: 600,
      color: "var(--text-primary)",
      lineHeight: 1.3,
      marginTop: "2.5rem",
      marginBottom: "0.625rem",
    }}>{children}</h2>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return (
    <p style={{
      fontSize: "0.9375rem",
      color: "var(--text-secondary)",
      lineHeight: 1.8,
      marginBottom: "1rem",
    }}>{children}</p>
  );
}

function A({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} style={{ color: "var(--accent)", textDecoration: "underline", textUnderlineOffset: "3px" }}>
      {children}
    </a>
  );
}

export default function TermsPage() {
  return (
    <ProseSection>
      <H1>Terms of Use</H1>
      <p style={{ fontSize: "0.825rem", color: "var(--text-muted)", marginBottom: "2.5rem", marginTop: "0.375rem" }}>
        <em>Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</em>
      </p>

      <H2>1. Acceptance</H2>
      <P>By using this website you agree to these Terms. If you do not agree, do not use the site.</P>

      <H2>2. Educational purpose &mdash; not financial or tax advice</H2>
      <P>
        This site was built as a <strong style={{ color: "var(--text-primary)" }}>personal educational project</strong> by
        a curious young adult and a colleague who has been doing his own taxes for 14+ years &mdash; consistently earning
        and saving more than many who use professional tax services. The calculator and all content
        are provided for <strong style={{ color: "var(--text-primary)" }}>informational purposes only</strong>.
        Nothing here constitutes tax, legal, financial, or investment advice. Always consult a licensed tax professional
        or financial advisor before making decisions based on calculator outputs.
      </P>

      <H2>3. No warranty</H2>
      <P>
        The calculator is provided &ldquo;as is.&rdquo; We make no warranty that results are accurate,
        complete, or up to date. Tax law changes frequently; verify against current IRS publications.
      </P>

      <H2>4. Intellectual property</H2>
      <P>
        Content, code, and branding on this site are the property of their respective creators.
        You may not reproduce or redistribute them without written permission.
      </P>

      <H2>5. Limitation of liability</H2>
      <P>
        To the maximum extent permitted by law, the creators of this site are not liable for any
        direct, indirect, incidental, or consequential damages arising from your use of the site
        or reliance on calculator results.
      </P>

      <H2>6. Governing law</H2>
      <P>These Terms are governed by the laws of the State of California, United States.</P>

      <H2>7. Changes</H2>
      <P>We may modify these Terms at any time. Continued use constitutes acceptance of the updated Terms.</P>

      <H2>8. Contact</H2>
      <P>Questions? Visit our <A href="/contact">Contact page</A>.</P>
    </ProseSection>
  );
}
