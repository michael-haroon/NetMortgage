import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy — NetMortgage" };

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
        This site (&ldquo;we,&rdquo; or &ldquo;us&rdquo;) operates NetMortgage as a
        free educational resource. We are not a licensed tax advisor, financial institution, or
        registered business. See our <A href="/contact">About page</A> for more context.
      </P>

      <H2>2. Information we collect</H2>
      <P>
        <strong style={{ color: "var(--text-primary)" }}>Without an account:</strong> The calculator
        runs entirely in your browser. No inputs, outputs, or identifying data are transmitted to our
        servers. You can use the full site anonymously.
      </P>
      <P>
        <strong style={{ color: "var(--text-primary)" }}>If you create an optional account:</strong>{" "}
        Authentication is handled by{" "}
        <A href="https://clerk.com/privacy">Clerk</A>, a third-party identity provider. When you sign
        up, Clerk collects and stores on our behalf:
      </P>
      <UL>
        <LI>Your email address and/or username</LI>
        <LI>A hashed password (Clerk never stores plaintext passwords)</LI>
        <LI>Sign-in timestamps and session metadata (device type, IP address, browser)</LI>
        <LI>Any calculator inputs and saved results you choose to store</LI>
      </UL>
      <P>
        Account creation is entirely optional. If you never sign up, none of the above applies to you.
      </P>
      <UL>
        <LI>
          <strong style={{ color: "var(--text-primary)" }}>Standard server logs.</strong>{" "}
          Your web host (Vercel) may log basic request metadata (IP, timestamp, path) as part of normal
          infrastructure operation, subject to their own privacy policy. We do not access or use these logs.
        </LI>
      </UL>

      <H2>3. How we use your information</H2>
      <P>
        For account holders, we use your information solely to authenticate you and to save and retrieve
        your calculator inputs and results. We do not sell, rent, or share your personal data with
        third parties for marketing purposes.
      </P>

      <H2>4. Third-party services</H2>
      <P>
        We use the following third-party services that may process your data:
      </P>
      <UL>
        <LI>
          <strong style={{ color: "var(--text-primary)" }}>Clerk</strong> — identity and authentication.{" "}
          <A href="https://clerk.com/privacy">Clerk Privacy Policy</A>
        </LI>
        <LI>
          <strong style={{ color: "var(--text-primary)" }}>Vercel</strong> — hosting and infrastructure.{" "}
          <A href="https://vercel.com/legal/privacy-policy">Vercel Privacy Policy</A>
        </LI>
      </UL>

      <H2>5. Security</H2>
      <P>
        The site is served over HTTPS. Account credentials are managed by Clerk, which is SOC 2
        certified. Saved calculator data is stored in our database and is only accessible to your
        authenticated account.
      </P>

      <H2>6. Changes</H2>
      <P>
        We may update this policy as the project evolves. Continued use of the site after changes
        constitutes acceptance. Material changes will be noted at the top of this page.
      </P>

      <H2>7. Contact</H2>
      <P>
        Questions about this policy? Visit our <A href="/contact">Contact page</A>.
      </P>
    </ProseSection>
  );
}
