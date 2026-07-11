import Link from "next/link";

export default function AuthCodeErrorPage() {
  return (
    <div style={{ maxWidth: "420px", margin: "6rem auto", padding: "0 1.5rem", textAlign: "center" }}>
      <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "1.875rem", fontWeight: 500, color: "var(--text-primary)", marginBottom: "1rem" }}>
        Confirmation Link Expired
      </h1>
      <p style={{ fontSize: "0.9375rem", color: "var(--text-secondary)", lineHeight: 1.65, marginBottom: "1.5rem" }}>
        This link has expired or is invalid. Please sign up again to receive a new confirmation email.
      </p>
      <Link href="/sign-up" className="btn-primary" style={{ textDecoration: "none", display: "inline-block" }}>
        Back to Sign Up
      </Link>
    </div>
  );
}
