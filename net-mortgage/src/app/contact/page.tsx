import type { Metadata } from "next";
import ContactForm from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact — My Financial Sidekick",
  description: "Get in touch with the My Financial Sidekick team.",
};

export default function ContactPage() {
  return (
    <div style={{ maxWidth: "720px", margin: "0 auto", padding: "4rem 1.5rem" }}>

      <section>
        <p style={{
          fontSize: "0.72rem",
          fontWeight: 600,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--accent)",
          marginBottom: "0.75rem",
        }}>Contact</p>
        <h1 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "2.5rem",
          fontWeight: 500,
          color: "var(--text-primary)",
          lineHeight: 1.18,
          marginBottom: "0.75rem",
        }}>Get in touch</h1>
        <p style={{
          fontSize: "0.9375rem",
          color: "var(--text-secondary)",
          lineHeight: 1.75,
          marginBottom: "2.5rem",
          maxWidth: "480px",
        }}>
          Found a bug, have a question, or just want to say hi? Send us a message.
          Your email is only used to reply and is never stored or shared.
        </p>
        <ContactForm />
      </section>

    </div>
  );
}
