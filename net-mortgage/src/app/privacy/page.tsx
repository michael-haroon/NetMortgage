import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy — My Financial Sidekick" };

function ProseSection({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      maxWidth: "720px",
      margin: "0 auto",
      padding: "4rem 1.5rem",
    }}>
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

function UL({ children }: { children: React.ReactNode }) {
  return (
    <ul style={{
      paddingLeft: "1.25rem",
      marginBottom: "1rem",
      display: "flex",
      flexDirection: "column",
      gap: "0.5rem",
    }}>{children}</ul>
  );
}

function LI({ children }: { children: React.ReactNode }) {
  return (
    <li style={{
      fontSize: "0.9375rem",
      color: "var(--text-secondary)",
      lineHeight: 1.75,
      listStyleType: "disc",
    }}>{children}</li>
  );
}

function A({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} style={{ color: "var(--accent)", textDecoration: "underline", textUnderlineOffset: "3px" }}>
      {children}
    </a>
  );
}

export default function PrivacyPage() {
  return (
    <ProseSection>
      <H1>Privacy Policy</H1>
      <p style={{ fontSize: "0.825rem", color: "var(--text-muted)", marginBottom: "2.5rem", marginTop: "0.375rem" }}>
        <em>Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</em>
      </p>

      <H2>1. Who we are</H2>
      <P>
        This site (&ldquo;we,&rdquo; or &ldquo;us&rdquo;) operates My Financial Sidekick as a
        free educational resource. We are not a licensed tax advisor, financial institution, or
        registered business. See our <A href="/contact">About page</A> for more context.
      </P>

      <H2>2. Information we collect</H2>
      <P>
        We currently collect <strong style={{ color: "var(--text-primary)" }}>no personal information</strong>.
        The calculator runs entirely in your browser. No inputs, outputs, or identifying data are transmitted to our servers.
      </P>
      <UL>
        <LI>
          <strong style={{ color: "var(--text-primary)" }}>Standard server logs.</strong>{" "}
          Your web host (Vercel) may log basic request metadata (IP, timestamp, path) as part of normal
          infrastructure operation, subject to their own privacy policy. We do not access or use these logs.
        </LI>
      </UL>

      <H2>3. Security</H2>
      <P>
        The site is served over HTTPS. Since we do not collect or store personal data at this time,
        there is no user data at risk.
      </P>

      <H2>4. Changes</H2>
      <P>
        We may update this policy as the project evolves. Continued use of the site after changes
        constitutes acceptance. Material changes will be noted at the top of this page.
      </P>

      <H2>5. Contact</H2>
      <P>
        Questions about this policy? Visit our <A href="/contact">Contact page</A>.
      </P>
    </ProseSection>
  );
}
