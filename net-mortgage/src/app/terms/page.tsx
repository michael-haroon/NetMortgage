import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Use" };

export default function TermsPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 py-12 prose prose-sm prose-gray">
      <h1>Terms of Use</h1>
      <p><em>Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</em></p>

      <h2>1. Acceptance</h2>
      <p>By using this website you agree to these Terms. If you do not agree, do not use the site.</p>

      <h2>2. Educational purpose — not financial or tax advice</h2>
      <p>This site was built as a <strong>personal educational project</strong> by a curious young
         adult and a colleague who has been doing his own taxes for 14+ years — consistently earning
         and saving more than many who use professional tax services. The calculator and all content
         are provided for <strong>informational purposes only</strong>. Nothing here constitutes tax,
         legal, financial, or investment advice. Always consult a licensed tax professional or
         financial advisor before making decisions based on calculator outputs.</p>

      <h2>3. No warranty</h2>
      <p>The calculator is provided &ldquo;as is.&rdquo; We make no warranty that results are accurate,
         complete, or up to date. Tax law changes frequently; verify against current IRS publications.</p>

      {/* ── FRAMEWORK: data-collection / lead-gen terms ──────────────────────────────
          Uncomment when an LLC is formed and a compliant data policy is in place.

      <h2>4. Data collection &amp; lead generation</h2>
      <p>By using the calculator you acknowledge that:</p>
      <ul>
        <li>We collect anonymous usage data as described in our <a href="/privacy">Privacy Policy</a>.</li>
        <li>Anonymised data — including income bracket, loan size, and geographic region — may be
          shared with or sold to financial partners (lenders, insurers, real-estate platforms) for
          marketing purposes.</li>
        <li>You can opt out at any time via the cookie consent banner or by contacting us.</li>
      </ul>

      ── END FRAMEWORK ── */}

      <h2>4. Intellectual property</h2>
      <p>Content, code, and branding on this site are the property of their respective creators.
         You may not reproduce or redistribute them without written permission.</p>

      <h2>5. Limitation of liability</h2>
      <p>To the maximum extent permitted by law, the creators of this site are not liable for any
         direct, indirect, incidental, or consequential damages arising from your use of the site
         or reliance on calculator results.</p>

      <h2>6. Governing law</h2>
      <p>These Terms are governed by the laws of the State of California, United States.</p>

      <h2>7. Changes</h2>
      <p>We may modify these Terms at any time. Continued use constitutes acceptance of the updated Terms.</p>

      <h2>8. Contact</h2>
      <p>Questions? Visit our <a href="/contact">Contact page</a>.</p>
    </article>
  );
}
