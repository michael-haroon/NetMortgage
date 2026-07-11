import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy — FinVISTA" };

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
        This site (&ldquo;we,&rdquo; or &ldquo;us&rdquo;) operates FinVISTA as a
        free educational resource. We are not a licensed tax advisor, financial institution, or
        registered business. See our <A href="/contact">About page</A> for more context.
      </P>

      <H2>2. Information we collect</H2>
      <P>
        The calculators are free to use without an account. When you use them without signing in,
        no calculator inputs or outputs are transmitted to our servers.
      </P>
      <P>
        If you create an account, we collect and store the following:
      </P>
      <UL>
        <LI>
          <strong style={{ color: "var(--text-primary)" }}>Account credentials.</strong>{" "}
          Your email address and a securely hashed password, managed by Supabase Auth.
        </LI>
        <LI>
          <strong style={{ color: "var(--text-primary)" }}>Saved profile data.</strong>{" "}
          Tax and loan inputs you choose to save via &ldquo;Save to profile&rdquo; — stored in
          our database so you can reload them across sessions. You control this data and can
          overwrite it at any time.
        </LI>
        <LI>
          <strong style={{ color: "var(--text-primary)" }}>Mortgage lead submissions.</strong>{" "}
          If you submit a request through the &ldquo;Get Custom Rates&rdquo; form, the information
          you provide (name, contact details, property and loan data) is stored so a mortgage
          professional can follow up with you.
        </LI>
        <LI>
          <strong style={{ color: "var(--text-primary)" }}>Standard server logs.</strong>{" "}
          Vercel (our host) and Supabase (our database and auth provider) may log basic request
          metadata as part of normal infrastructure operation, subject to their own privacy policies.
        </LI>
      </UL>

      <H2>3. How we use your data</H2>
      <P>
        We use account and profile data solely to provide the service — restoring your saved
        inputs across sessions. We use mortgage lead data solely to connect you with rate
        information you requested. We do not sell your data, share it with advertisers, or use
        it for any purpose beyond operating the platform.
      </P>

      <H2>4. Data retention and deletion</H2>
      <P>
        You may delete your saved profile at any time by overwriting it or contacting us. To
        request full account deletion, use our <A href="/contact">Contact page</A> and we will
        remove your data within a reasonable time.
      </P>

      <H2>5. Security</H2>
      <P>
        All data is transmitted over HTTPS. Passwords are never stored in plain text. Account
        authentication is handled by Supabase, which uses industry-standard security practices.
      </P>

      <H2>6. Disclaimer</H2>
      <P>
        FinVISTA is an educational tool. Results are for informational purposes only and do not
        constitute tax, financial, or legal advice. Always consult a qualified professional before
        making financial decisions.
      </P>

      <H2>7. Changes</H2>
      <P>
        We may update this policy as the project evolves. Continued use of the site after changes
        constitutes acceptance. Material changes will be noted at the top of this page.
      </P>

      <H2>8. Contact</H2>
      <P>
        Questions about this policy? Visit our <A href="/contact">Contact page</A>.
      </P>
    </ProseSection>
  );
}
