import type { Metadata } from "next";
import ContactForm from "./ContactForm";

export const metadata: Metadata = {
  title: "About & Contact — NetMortgage",
  description: "Learn who built the Net Mortgage Calculator and get in touch.",
};

export default function ContactPage() {
  return (
    <div style={{ maxWidth: "720px", margin: "0 auto", padding: "4rem 1.5rem" }}>

      {/* About */}
      <section style={{ marginBottom: "3.5rem" }}>
        <p style={{
          fontSize: "0.72rem",
          fontWeight: 600,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--accent)",
          marginBottom: "0.75rem",
        }}>About this site</p>
        <h1 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "2.5rem",
          fontWeight: 500,
          color: "var(--text-primary)",
          lineHeight: 1.18,
          marginBottom: "1.75rem",
        }}>Built by curiosity,<br />not a financial firm.</h1>

        <div style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-accent)",
          borderRadius: "10px",
          padding: "1.25rem 1.5rem",
          marginBottom: "2rem",
        }}>
          <p style={{
            fontSize: "0.875rem",
            color: "var(--text-secondary)",
            lineHeight: 1.75,
          }}>
            <strong style={{ color: "var(--accent)", fontWeight: 600 }}>This is an educational project, not a service.</strong>{" "}
            We do not provide tax advice, financial advice, or any professional services. All calculator
            results are estimates for informational purposes only. Always verify with a licensed tax
            professional before making financial decisions.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {[
            `This calculator was built by two people who got curious about a question most mortgage calculators ignore: what does a home actually cost after you factor in the federal tax deductions?`,
            `One of us is a young adult learning about personal finance and homeownership for the first time. The other has been doing his own taxes for over 14 years — and has consistently come out ahead of friends who paid for professional tax services by simply taking the time to understand how the numbers work.`,
            `We built this tool to make that understanding accessible. The math behind mortgage interest deductions, the SALT cap, AMT, and PMI is genuinely complicated — but it's not magic. We wanted a calculator that shows the real picture instead of hiding it behind a "contact a lender" button.`,
            `This site is free, collects no personal data, and has no ads. It's just a tool we wanted to exist.`,
          ].map((text, i) => (
            <p key={i} style={{
              fontSize: "0.9375rem",
              color: "var(--text-secondary)",
              lineHeight: 1.8,
            }}>{text}</p>
          ))}
        </div>
      </section>

      {/* Disclaimer */}
      <section style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        borderRadius: "10px",
        padding: "1.5rem",
        marginBottom: "3.5rem",
      }}>
        <p style={{
          fontSize: "0.68rem",
          fontWeight: 600,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--text-muted)",
          marginBottom: "0.75rem",
        }}>Disclaimer</p>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.75 }}>
          We are not licensed tax advisors, financial planners, accountants, or attorneys. Nothing
          on this site constitutes professional advice of any kind. Calculator outputs are estimates
          based on publicly available IRS rules and may not reflect your specific situation. Use
          this tool to build intuition &mdash; then confirm the numbers with a qualified professional
          before making any decisions.
        </p>
      </section>

      {/* Contact form */}
      <section>
        <h2 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "1.875rem",
          fontWeight: 500,
          color: "var(--text-primary)",
          marginBottom: "0.5rem",
        }}>Get in touch</h2>
        <p style={{
          fontSize: "0.875rem",
          color: "var(--text-secondary)",
          lineHeight: 1.7,
          marginBottom: "2rem",
        }}>
          Found a bug, have a question, or just want to say hi? Send us a message.
          Your email is only used to reply and is never stored or shared.
        </p>
        <ContactForm />
      </section>

    </div>
  );
}
