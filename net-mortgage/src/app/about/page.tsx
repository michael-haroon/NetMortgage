import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About — FinVISTA",
  description: "Learn who built FinVISTA and why.",
};

export default function AboutPage() {
  return (
    <div style={{ maxWidth: "720px", margin: "0 auto", padding: "4rem 1.5rem" }}>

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
        }}>
          <span style={{ color: "var(--accent)", fontWeight: 700, letterSpacing: "0.04em" }}>FinVISTA</span>
          <br />
          <span style={{ fontSize: "1.45rem", fontWeight: 500, color: "var(--text-primary)", letterSpacing: "0.01em" }}>Helping average individuals make informed financial decisions</span>
        </h1>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <p style={{ fontSize: "0.9375rem", color: "var(--text-secondary)", lineHeight: 1.8 }}>
            FinVISTA is a platform created to help everyday individuals make informed financial decisions by providing calculators and educational articles.  Our content is developed with an {" "}
            <span style={{ color: "var(--accent)", fontWeight: 600 }}>everyday average individual</span> in mind as the end user, and as such make approximations and simplifing assumptions whose impacts are deemed by us as minimal on one's financial analyses at hand.
          </p>
          <p style={{ fontSize: "0.9375rem", color: "var(--text-secondary)", lineHeight: 1.8 }}>
            Take for example our{" "}
            <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Net Mortgage Payment Calculators</span>,
            {" "}which calculate the effective mortgage payment after factoring in federal and state income tax savings realized.{"  "}
            Perhaps many are aware that there is an income tax saving realized by deducting home mortgage interest and property tax, but{" "}
            <span style={{ color: "var(--text-primary)", fontStyle: "italic" }}>how much really is that tax saving is a very difficult question to answer, as it involves navigating through one&apos;s tax returns, home ownership status, outstanding and prospective mortgage loans, and current tax code</span>.{"  "}
            The perfect answer to this question can perhaps be obtained by consulting a licensed tax professional, but those consultations are not free, and not ones that are accessible to an average individual year round.
          </p>
          <p style={{ fontSize: "0.9375rem", color: "var(--text-secondary)", lineHeight: 1.8 }}>
            Our <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Net Mortgage Payment Calculators</span> implement an algorithm that takes into account the nuanced tax code details (e.g., maximum mortgage interest deductions, state and local tax deduction limits and phase out, etc.) and compute a good approximation of tax savings based on about a dozen of entries from the user, allowing the user to see a more comprehensive picture of home ownership cost.{"  "}
            This monthly tax saving can easily be over $1500 - wouldn&apos;t you want to know that as you evaluate your finances before purchasing a house?
          </p>
        </div>
      </section>

      <section style={{ marginBottom: "3.5rem" }}>
        <p style={{
          fontSize: "0.72rem",
          fontWeight: 600,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--accent)",
          marginBottom: "0.75rem",
        }}>Who We Are</p>
        <h2 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "1.75rem",
          fontWeight: 500,
          color: "var(--text-primary)",
          lineHeight: 1.2,
          marginBottom: "1.5rem",
        }}>The people behind FinVISTA</h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>

          {/* Founder 1 */}
          <div style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "10px",
            padding: "1.25rem 1.5rem",
          }}>
            <p style={{ fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.25rem" }}>FMM </p>
            <p style={{ fontSize: "0.75rem", color: "var(--accent)", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "0.75rem" }}>Founder &amp; CEO</p>
            <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.75, marginBottom: "0.75rem", fontStyle: "italic" }}>
              An electrical and computer engineer by profession and education, with an advanced engineering degree from the University of Southern California, and over two decades of engineering experience in the satellite communications industry, with positions ranging from individual contributor all the way to Director of Engineering. My passion throughout my career has been developing a deep understanding of customers&apos; complex problems and providing them concrete solution options to such problems, either by performing mathematical analysis, developing complex computer code, or leading a team to develop such solutions.
            </p>
            <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.75, fontStyle: "italic" }}>
              It is this passion of solving problems that drove me to create FinVISTA, a forum that helps average individuals make informed financial decisions. Finances and taxes have been an area of interest to me since I graduated college over two decades ago, and I have developed dozens of spreadsheets over the years to help myself and my friends better understand financial impacts of things like the real effective cost of buying a house after tax savings are factored, interest and tax implications of refinancing, etc. Many of these spreadsheets have now translated on FinVISTA into friendly and simple-to-use web calculators, which individuals can use to make informed financial decisions. FinVISTA&apos;s initial focus is mortgage related questions, but I hope that it grows over time to support various aspects of personal finances.
            </p>
          </div>

          {/* Founder 2 */}
          <div style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "10px",
            padding: "1.25rem 1.5rem",
          }}>
            <p style={{ fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.25rem" }}>MH</p>
            <p style={{ fontSize: "0.75rem", color: "var(--accent)", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "0.75rem" }}>Co-Founder &amp; Title</p>
            <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.75 }}>
              Brief bio — background, expertise, and what motivated them to build FinVISTA.
            </p>
          </div>

        </div>
      </section>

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
        }}></p>
        <strong style={{ color: "var(--accent)", fontWeight: 600 }}>DISCLAIMER:</strong>{" "}
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.75 }}>
          We are not licensed tax advisors, financial planners, accountants, or attorneys, and we 
          do not provide tax advice, financial advice, or any professional services. Nothing on this 
          site constitutes professional advice of any kind. All calculator results are estimates for 
          informational purposes only. Always verify with licenses professionals before making 
          financial decisions.
        </p>
      </section>

      <div>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.7 }}>
          Have a question or found a bug?{" "}
          <Link href="/contact" style={{ color: "var(--accent)", textDecoration: "none" }}>
            Get in touch &rarr;
          </Link>
        </p>
      </div>

    </div>
  );
}
