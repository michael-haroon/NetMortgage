import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 py-12 prose prose-sm prose-gray">
      <h1>Privacy Policy</h1>
      <p><em>Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</em></p>

      <h2>1. Who we are</h2>
      <p>This site (&ldquo;we,&rdquo; or &ldquo;us&rdquo;) operates the Net Mortgage Calculator as a
         free educational resource. We are not a licensed tax advisor, financial institution, or
         registered business. See our <a href="/contact">About page</a> for more context.</p>

      <h2>2. Information we collect</h2>
      <p>We currently collect <strong>no personal information</strong>. The calculator runs entirely
         in your browser. No inputs, outputs, or identifying data are transmitted to our servers.</p>
      <ul>
        <li><strong>Standard server logs.</strong> Your web host (Vercel) may log basic request
          metadata (IP, timestamp, path) as part of normal infrastructure operation, subject to
          their own privacy policy. We do not access or use these logs.</li>
        {/* ── FRAMEWORK: cookie & anonymous-ID tracking ────────────────────────────────
            Uncomment when an LLC is formed and legal coverage is in place.

        <li><strong>Cookies &amp; anonymous identifiers.</strong> On your first visit we set a
          persistent cookie (<code>gfs_visitor</code>) containing a random UUID to correlate
          activity across sessions for analytics purposes. A consent cookie (<code>gfs_consent</code>)
          records your preference.</li>
        <li><strong>Usage metadata.</strong> Calculator interactions may log: approximate IP address,
          browser user agent, referring URL, and calculator inputs/outputs. No name or email is
          collected unless voluntarily provided.</li>

        ── END FRAMEWORK ── */}
      </ul>

      {/* ── FRAMEWORK: lead-gen / data sharing section ──────────────────────────────
          Uncomment when an LLC is formed and a compliant data-sharing policy is in place.

      <h2>3. How we use your information</h2>
      <ul>
        <li>To provide and improve the calculator.</li>
        <li>To build anonymised audience segments for advertising and lead-generation purposes.</li>
        <li>To share or sell aggregated lead data with financial partners such as lenders,
          insurance providers, and real-estate services. No name or email is sold without consent.</li>
        <li>To comply with legal obligations.</li>
      </ul>

      <h2>4. Cookies</h2>
      <p>We use first-party cookies for visitor identification and consent tracking. We may integrate
         third-party analytics (e.g., Google Analytics 4) subject to their respective privacy policies.
         You can decline non-essential cookies via the banner on first visit.</p>

      <h2>5. Your rights &amp; opt-out</h2>
      <ul>
        <li><strong>Do Not Sell My Personal Information (CCPA).</strong> California residents may
          opt out of the sale of personal information by clicking &ldquo;Decline&rdquo; on the
          cookie banner or by visiting our <a href="/contact">Contact page</a>.</li>
        <li><strong>GDPR / EEA.</strong> You have the right to access, rectify, or erase data we
          hold about your anonymous ID. Contact us via our <a href="/contact">Contact page</a>.</li>
        <li>You may delete cookies via your browser settings at any time.</li>
      </ul>

      <h2>6. Data retention</h2>
      <p>Lead event records are retained for up to 3 years, after which they are deleted or anonymised.</p>

      ── END FRAMEWORK ── */}

      <h2>3. Security</h2>
      <p>The site is served over HTTPS. Since we do not collect or store personal data at this time,
         there is no user data at risk.</p>

      <h2>4. Changes</h2>
      <p>We may update this policy as the project evolves. Continued use of the site after changes
         constitutes acceptance. Material changes will be noted at the top of this page.</p>

      <h2>5. Contact</h2>
      <p>Questions about this policy? Visit our <a href="/contact">Contact page</a>.</p>
    </article>
  );
}
