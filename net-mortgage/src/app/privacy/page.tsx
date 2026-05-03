import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 py-12 prose prose-sm prose-gray">
      <h1>Privacy Policy</h1>
      <p><em>Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</em></p>

      <h2>1. Who we are</h2>
      <p>NetMortgage (&ldquo;Company,&rdquo; &ldquo;we,&rdquo; or &ldquo;us&rdquo;) operates the Net Mortgage Calculator
         at this website. We are not a licensed tax advisor or financial institution.</p>

      <h2>2. Information we collect</h2>
      <p>We collect information <strong>without requiring you to create an account</strong>:</p>
      <ul>
        <li><strong>Cookies &amp; anonymous identifiers.</strong> On your first visit we set a persistent cookie
          (<code>gfs_visitor</code>) containing a random UUID. This ID is used to correlate your activity
          across sessions for analytics and lead-generation purposes. A consent cookie (<code>gfs_consent</code>)
          records your preference.</li>
        <li><strong>Usage metadata.</strong> Each calculator interaction logs: approximate IP address
          (for geographic region), browser user agent, referring URL, pages viewed, and calculator
          inputs/outputs (loan size, income bracket, estimated tax savings). No name or email is collected
          unless you voluntarily provide it elsewhere on the site.</li>
        <li><strong>Automatically collected data.</strong> Standard web-server logs (IP, timestamp,
          request path) retained for up to 90 days.</li>
      </ul>

      <h2>3. How we use your information</h2>
      <ul>
        <li>To provide and improve the calculator.</li>
        <li>To build anonymised audience segments (e.g., &ldquo;high-income first-time buyer&rdquo;) for
          advertising and lead-generation purposes.</li>
        <li>To share or sell aggregated lead data — including anonymous ID, geographic region, income
          bracket, and loan size — with financial partners such as lenders, insurance providers, and
          real-estate services. <strong>No name or email is sold without your consent.</strong></li>
        <li>To comply with legal obligations.</li>
      </ul>

      <h2>4. Cookies</h2>
      <p>We use first-party cookies for visitor identification and consent tracking. We may integrate
         third-party analytics (e.g., Google Analytics 4) which set their own cookies subject to their
         respective privacy policies. You can decline non-essential cookies via the banner on first visit.</p>

      <h2>5. Your rights &amp; opt-out</h2>
      <ul>
        <li><strong>Do Not Sell My Personal Information (CCPA).</strong> California residents may opt out
          of the sale of personal information by clicking &ldquo;Decline&rdquo; on the cookie banner or by
          emailing <a href="mailto:privacy@netmortgage.com">privacy@netmortgage.com</a>.</li>
        <li><strong>GDPR / EEA.</strong> You have the right to access, rectify, or erase data we hold
          about your anonymous ID. Contact us at the email above.</li>
        <li>You may delete cookies via your browser settings at any time. A new anonymous ID will be
          assigned on your next visit.</li>
      </ul>

      <h2>6. Data retention</h2>
      <p>Lead event records are retained for up to 3 years, after which they are deleted or anonymised.</p>

      <h2>7. Security</h2>
      <p>We use industry-standard measures (HTTPS, access controls) to protect stored data. No method
         of transmission is 100% secure.</p>

      <h2>8. Changes</h2>
      <p>We may update this policy. Continued use of the site after changes constitutes acceptance.
         Material changes will be highlighted at the top of this page.</p>

      <h2>9. Contact</h2>
      <p><a href="mailto:privacy@netmortgage.com">privacy@netmortgage.com</a></p>
    </article>
  );
}
