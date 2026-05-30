import Link from "next/link";

/* ── Noise/grain SVG overlay ─────────────────────────────────────────────── */
function GrainOverlay() {
  return (
    <svg
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        opacity: 0.025,
        zIndex: 0,
      }}
    >
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
}

/* ── Custom SVG icons — thin-line, stroke-based, themed ─────────────────── */

function IconMortgageInterest() {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden>
      {/* House outline */}
      <path d="M4 14L16 4L28 14" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M7 12V26H25V12" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      {/* Interest curve — downward arc inside house */}
      <path d="M11 21C11 21 13 17 16 17C19 17 21 21 21 21" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round"/>
      {/* Small percent tick on curve */}
      <circle cx="21" cy="21" r="1" fill="var(--accent)"/>
      <circle cx="11" cy="21" r="1" fill="var(--accent)"/>
    </svg>
  );
}

function IconSaltCap() {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden>
      {/* Capitol dome */}
      <path d="M8 18C8 12.477 11.582 8 16 8C20.418 8 24 12.477 24 18" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round"/>
      {/* Base columns */}
      <line x1="6" y1="18" x2="26" y2="18" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="4" y1="22" x2="28" y2="22" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round"/>
      {/* Three columns */}
      <line x1="11" y1="18" x2="11" y2="22" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round"/>
      <line x1="16" y1="18" x2="16" y2="22" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round"/>
      <line x1="21" y1="18" x2="21" y2="22" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round"/>
      {/* Cap line / ceiling */}
      <line x1="10" y1="6" x2="22" y2="6" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 2"/>
    </svg>
  );
}

function IconPmiAmt() {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden>
      {/* Shield */}
      <path d="M16 4L6 8V16C6 21.523 10.477 27 16 28C21.523 27 26 21.523 26 16V8L16 4Z"
        stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      {/* AMT calculation lines inside shield */}
      <line x1="11" y1="15" x2="15" y2="19" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round"/>
      <line x1="15" y1="19" x2="21" y2="12" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round"/>
      {/* Dot at check start */}
      <circle cx="11" cy="15" r="1" fill="var(--accent)"/>
    </svg>
  );
}

function IconRentVsBuy() {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden>
      {/* Balance/scale arm */}
      <line x1="16" y1="6" x2="16" y2="26" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="4" y1="13" x2="28" y2="13" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round"/>
      {/* Left pan — house */}
      <path d="M4 17L8 13.5L12 17V22H4V17Z" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      {/* Right pan — key */}
      <circle cx="23" cy="18" r="3" stroke="var(--accent)" strokeWidth="1.25"/>
      <line x1="26" y1="18" x2="29" y2="18" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round"/>
      <line x1="28" y1="18" x2="28" y2="20" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round"/>
      <line x1="27" y1="18" x2="27" y2="21" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round"/>
    </svg>
  );
}

function IconTaxBracket() {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden>
      {/* Ascending bracket steps */}
      <rect x="4" y="22" width="5" height="4" stroke="var(--accent)" strokeWidth="1.25" strokeLinejoin="round"/>
      <rect x="9" y="17" width="5" height="9" stroke="var(--accent)" strokeWidth="1.25" strokeLinejoin="round"/>
      <rect x="14" y="12" width="5" height="14" stroke="var(--accent)" strokeWidth="1.25" strokeLinejoin="round"/>
      <rect x="19" y="7" width="5" height="19" stroke="var(--accent)" strokeWidth="1.25" strokeLinejoin="round"/>
      {/* Percentage symbol above */}
      <circle cx="26" cy="6" r="1" stroke="var(--accent)" strokeWidth="1"/>
      <circle cx="29" cy="3" r="1" stroke="var(--accent)" strokeWidth="1"/>
      <line x1="25" y1="7" x2="30" y2="2" stroke="var(--accent)" strokeWidth="1" strokeLinecap="round"/>
    </svg>
  );
}

function IconDownPayment() {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden>
      {/* Target/bullseye */}
      <circle cx="16" cy="16" r="12" stroke="var(--accent)" strokeWidth="1.25" strokeOpacity="0.4"/>
      <circle cx="16" cy="16" r="8" stroke="var(--accent)" strokeWidth="1.25" strokeOpacity="0.65"/>
      <circle cx="16" cy="16" r="4" stroke="var(--accent)" strokeWidth="1.5"/>
      {/* Arrow pointing to center from top-right */}
      <line x1="24" y1="8" x2="19" y2="13" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M24 8L21 8L24 11" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    </svg>
  );
}

function IconGuides() {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden>
      {/* Open book */}
      <path d="M4 8C4 8 10 7 16 10V26C16 26 10 23 4 24V8Z" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M28 8C28 8 22 7 16 10V26C16 26 22 23 28 24V8Z" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      {/* Text lines on left page */}
      <line x1="7" y1="14" x2="13" y2="13" stroke="var(--accent)" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.7"/>
      <line x1="7" y1="17" x2="13" y2="16" stroke="var(--accent)" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.7"/>
      <line x1="7" y1="20" x2="11" y2="19.5" stroke="var(--accent)" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.7"/>
      {/* Dollar sign on right page */}
      <line x1="19" y1="13" x2="19" y2="21" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round"/>
      <path d="M17 15C17 15 17 13.5 19 13.5C21 13.5 22 14.5 21 16C20 17 17.5 17 17.5 18.5C17.5 20 19 20.5 21 19.5" stroke="var(--accent)" strokeWidth="1" strokeLinecap="round"/>
    </svg>
  );
}

/* Empty state icon for calculator */
export function IconCalculatorEmpty() {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" width="28" height="28" aria-hidden>
      {/* Calculator body */}
      <rect x="6" y="6" width="28" height="28" rx="4" stroke="var(--accent)" strokeWidth="1.5"/>
      {/* Display area */}
      <rect x="10" y="10" width="20" height="7" rx="1.5" stroke="var(--accent)" strokeWidth="1.25" strokeOpacity="0.6"/>
      {/* Digit on display */}
      <line x1="20" y1="12" x2="24" y2="12" stroke="var(--accent)" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.5"/>
      <line x1="22" y1="12" x2="22" y2="15" stroke="var(--accent)" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.5"/>
      {/* Button grid: 3x3 */}
      {[
        [10,21],[16,21],[22,21],[28,21],
        [10,27],[16,27],[22,27],[28,27],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="1.75"
          stroke="var(--accent)" strokeWidth="1"
          opacity={i === 7 ? 1 : 0.4}
          fill={i === 7 ? "rgba(200,168,75,0.12)" : "none"}
        />
      ))}
    </svg>
  );
}

/* ── Decorative number for the how-it-works section ─────────────────────── */
function HiwNumber({ n }: { n: string }) {
  return (
    <span style={{
      fontFamily: "'Cormorant Garamond', Georgia, serif",
      fontSize: "4.5rem",
      fontWeight: 300,
      color: "var(--accent)",
      lineHeight: 1,
      opacity: 0.35,
      display: "block",
      marginBottom: "-0.75rem",
    }}>{n}</span>
  );
}

/* ── Feature strip card ──────────────────────────────────────────────────── */
function FeatureCell({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div style={{
      padding: "2rem 2rem",
      borderRight: "1px solid var(--border)",
      background: "transparent",
    }}>
      <div style={{
        width: "2.25rem",
        height: "2.25rem",
        borderRadius: "8px",
        background: "var(--accent-dim)",
        border: "1px solid var(--border-accent)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: "1rem",
      }}>{icon}</div>
      <h3 style={{
        fontFamily: "'Cormorant Garamond', Georgia, serif",
        fontSize: "1.25rem",
        fontWeight: 600,
        color: "var(--text-primary)",
        marginBottom: "0.5rem",
        lineHeight: 1.3,
      }}>{title}</h3>
      <p style={{
        fontSize: "0.825rem",
        color: "var(--text-secondary)",
        lineHeight: 1.7,
      }}>{body}</p>
    </div>
  );
}

/* ── Upcoming section card ───────────────────────────────────────────────── */
function SoonCard({
  icon,
  title,
  desc,
  pill,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  pill?: string;
}) {
  return (
    <div style={{
      background: "var(--bg-card)",
      border: "1px solid var(--border)",
      borderRadius: "12px",
      padding: "1.5rem",
      position: "relative",
      overflow: "hidden",
    }}>
      {pill && (
        <span style={{
          position: "absolute",
          top: "1rem",
          right: "1rem",
          fontSize: "0.65rem",
          fontWeight: 600,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          background: "var(--accent-dim)",
          border: "1px solid var(--border-accent)",
          color: "var(--accent)",
          padding: "0.2rem 0.5rem",
          borderRadius: "4px",
        }}>{pill}</span>
      )}
      <div style={{
        width: "2rem",
        height: "2rem",
        borderRadius: "7px",
        background: "var(--accent-dim)",
        border: "1px solid var(--border-accent)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: "0.875rem",
      }}>{icon}</div>
      <h4 style={{
        fontFamily: "'Cormorant Garamond', Georgia, serif",
        fontSize: "1.1rem",
        fontWeight: 600,
        color: "var(--text-primary)",
        marginBottom: "0.4rem",
      }}>{title}</h4>
      <p style={{
        fontSize: "0.8rem",
        color: "var(--text-secondary)",
        lineHeight: 1.65,
      }}>{desc}</p>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div>
      {/* ───────────────────────── HERO ───────────────────────────────────── */}
      <section style={{
        position: "relative",
        overflow: "hidden",
        padding: "7rem 1.5rem 6rem",
        borderBottom: "1px solid var(--border)",
      }}>
        <div style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse 900px 500px at 20% 50%, rgba(200,168,75,0.05) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />
        <GrainOverlay />

        <div className="hero-grid" style={{
          maxWidth: "1120px",
          margin: "0 auto",
          position: "relative",
          zIndex: 1,
        }}>
          {/* Left */}
          <div>
            <div
              className="animate-fade-up"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                border: "1px solid var(--border-accent)",
                background: "var(--accent-dim)",
                borderRadius: "999px",
                padding: "0.3rem 0.875rem",
                marginBottom: "1.75rem",
              }}
            >
              <span style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: "var(--accent)",
                display: "inline-block",
              }} />
              <span style={{
                fontSize: "0.72rem",
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--accent)",
              }}>OBBBA 2025 Tax Rules Applied</span>
            </div>

            <h1
              className="animate-fade-up delay-1"
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "clamp(2.75rem, 6vw, 4.25rem)",
                fontWeight: 500,
                color: "var(--text-primary)",
                lineHeight: 1.12,
                letterSpacing: "-0.01em",
                marginBottom: "1.5rem",
              }}
            >
              What is your home
              <br />
              <em style={{ color: "var(--accent)", fontStyle: "italic" }}>actually</em> costing you?
            </h1>

            <p
              className="animate-fade-up delay-2"
              style={{
                fontSize: "1.0625rem",
                color: "var(--text-secondary)",
                lineHeight: 1.75,
                maxWidth: "440px",
                marginBottom: "2.25rem",
              }}
            >
              Most mortgage calculators ignore your tax savings. Ours doesn&apos;t.
              Enter your tax return numbers and loan details to see your real net
              monthly cost after federal and state deductions.
            </p>

            <div
              className="animate-fade-up delay-3"
              style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}
            >
              <Link href="/calculator" className="btn-primary">
                Calculate My Net Payment &rarr;
              </Link>
              <Link href="#how" className="btn-ghost">
                How it works
              </Link>
            </div>

            <div
              className="animate-fade-up delay-4"
              style={{
                marginTop: "2.5rem",
                display: "flex",
                gap: "2rem",
                flexWrap: "wrap",
              }}
            >
              {[
                ["Federal + State", "Tax savings computed"],
                ["SALT $40k cap", "OBBBA 2025"],
                ["PMI deduction", "Reinstated 2026+"],
              ].map(([label, sub]) => (
                <div key={label}>
                  <p style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-primary)" }}>{label}</p>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right — decorative results preview */}
          <div
            className="hero-right animate-fade-up delay-3"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "16px",
              padding: "1.75rem",
              boxShadow: "0 32px 80px rgba(0,0,0,0.5)",
            }}
          >
            <p style={{
              fontSize: "0.7rem",
              fontWeight: 600,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--text-muted)",
              marginBottom: "1.25rem",
            }}>Example — $600k loan &middot; 6.75% &middot; MFJ &middot; CA</p>

            <div style={{ marginBottom: "1.5rem" }}>
              <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", marginBottom: "0.25rem" }}>True monthly housing cost</p>
              <p style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "3.5rem",
                fontWeight: 500,
                color: "var(--text-primary)",
                lineHeight: 1,
              }}>$3,821<span style={{ fontSize: "1.5rem", color: "var(--text-muted)" }}>/mo</span></p>
              <p style={{ fontSize: "0.75rem", color: "var(--green)", marginTop: "0.25rem" }}>&darr; $1,204/mo savings vs. gross payment</p>
            </div>

            {[
              ["Principal & Interest", "$3,894"],
              ["Property Tax", "$625"],
              ["PMI", "$150"],
              ["Home Insurance", "$183"],
              ["Total before tax", "$4,852"],
              ["Federal tax savings", "&minus;$671"],
              ["State tax savings", "&minus;$360"],
            ].map(([label, val], i) => {
              const isSubtotal = label === "Total before tax";
              const isSaving = label.includes("savings");
              const isLast = i === 6;
              return (
                <div
                  key={label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.45rem 0",
                    borderTop: isSubtotal ? "1px solid var(--border)" : undefined,
                    marginTop: isSubtotal ? "0.25rem" : undefined,
                    borderBottom: isLast ? "1px solid var(--border)" : undefined,
                    paddingBottom: isLast ? "0.75rem" : undefined,
                  }}
                >
                  <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                    {label}
                  </span>
                  <span
                    style={{
                      fontSize: "0.8125rem",
                      fontWeight: isSubtotal ? 600 : 500,
                      color: isSaving ? "var(--green)" : "var(--text-primary)",
                    }}
                    dangerouslySetInnerHTML={{ __html: val }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────────────────────── FEATURE STRIP ─────────────────────────── */}
      <section style={{ borderBottom: "1px solid var(--border)" }}>
        <div style={{ maxWidth: "1120px", margin: "0 auto" }}>
          <div className="features-grid" style={{ borderLeft: "1px solid var(--border)" }}>
            <FeatureCell
              icon={<IconMortgageInterest />}
              title="Mortgage Interest Deduction"
              body="Deductible on the first $750k of acquisition debt. We compute Year-1 interest precisely from your loan amount, rate, and term."
            />
            <FeatureCell
              icon={<IconSaltCap />}
              title="SALT Cap — OBBBA 2025"
              body="The One Big Beautiful Bill raised SALT to $40k with a 30% phase-down above $500k MAGI. We apply the exact statutory formula."
            />
            <FeatureCell
              icon={<IconPmiAmt />}
              title="PMI & AMT Aware"
              body="PMI deduction reinstated for 2026+ under OBBBA. AMT is computed before and after the purchase so you see the true marginal picture."
            />
          </div>
        </div>
      </section>

      {/* ───────────────────────── HOW IT WORKS ──────────────────────────── */}
      <section id="how" style={{ borderBottom: "1px solid var(--border)", padding: "5rem 1.5rem" }}>
        <div className="hiw-grid" style={{ maxWidth: "1120px", margin: "0 auto" }}>
          <div>
            <p style={{
              fontSize: "0.72rem",
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "var(--accent)",
              marginBottom: "0.75rem",
            }}>HOW IT WORKS</p>
            <h2 style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: "2.5rem",
              fontWeight: 500,
              color: "var(--text-primary)",
              lineHeight: 1.18,
              marginBottom: "1.25rem",
            }}>Three steps to clarity</h2>
            <p style={{
              fontSize: "0.9rem",
              color: "var(--text-secondary)",
              lineHeight: 1.75,
              marginBottom: "2rem",
              maxWidth: "280px",
            }}>
              Results update live as you type &mdash; no submit button needed.
            </p>
            <Link href="/calculator" className="btn-primary" style={{ display: "inline-block" }}>
              Open Calculator &rarr;
            </Link>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
            {[
              {
                n: "01",
                title: "Enter your tax information",
                desc: "Filing status, AGI, taxable income, and prior-year SALT — pulled directly from your 1040 and Schedule A.",
              },
              {
                n: "02",
                title: "Enter your loan details",
                desc: "Loan amount, interest rate, term, PMI, and monthly property tax for the home you're considering.",
              },
              {
                n: "03",
                title: "See your true net cost instantly",
                desc: "Federal and state tax savings are applied automatically. Every result shows the tax year and rules in effect.",
              },
            ].map(({ n, title, desc }, i) => (
              <div
                key={n}
                style={{
                  display: "flex",
                  gap: "1.5rem",
                  padding: "2rem 0",
                  borderTop: i > 0 ? "1px solid var(--border)" : undefined,
                  alignItems: "flex-start",
                }}
              >
                <div style={{ flexShrink: 0, paddingTop: "0.5rem" }}>
                  <HiwNumber n={n} />
                </div>
                <div>
                  <h4 style={{
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: "1.375rem",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    marginBottom: "0.375rem",
                  }}>{title}</h4>
                  <p style={{
                    fontSize: "0.8625rem",
                    color: "var(--text-secondary)",
                    lineHeight: 1.7,
                  }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────────────── COMING SOON ───────────────────────────── */}
      <section style={{ borderBottom: "1px solid var(--border)", padding: "5rem 1.5rem" }}>
        <div className="soon-grid" style={{ maxWidth: "1120px", margin: "0 auto" }}>
          <div>
            <p style={{
              fontSize: "0.72rem",
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "var(--text-muted)",
              marginBottom: "0.75rem",
            }}>COMING SOON</p>
            <h2 style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: "2.5rem",
              fontWeight: 500,
              color: "var(--text-primary)",
              lineHeight: 1.18,
              marginBottom: "1rem",
            }}>Beyond the mortgage</h2>
            <p style={{
              fontSize: "0.9rem",
              color: "var(--text-secondary)",
              lineHeight: 1.75,
              maxWidth: "260px",
            }}>
              We&apos;re building a complete personal finance and tax education platform &mdash;
              starting with the biggest financial decision most people ever make.
            </p>
          </div>

          <div className="soon-cards">
            <SoonCard
              icon={<IconRentVsBuy />}
              title="Rent vs. Buy Analysis"
              desc="Compare the full 5-year and 10-year financial picture of renting versus buying in your market."
              pill="Q3 2025"
            />
            <SoonCard
              icon={<IconTaxBracket />}
              title="Tax Bracket Explorer"
              desc="Interactive visualization of how income, deductions, and life events shift your effective tax rate."
              pill="Q4 2025"
            />
            <SoonCard
              icon={<IconDownPayment />}
              title="Down Payment Optimizer"
              desc="Model the trade-off between larger down payments, eliminating PMI, and keeping liquidity invested."
            />
            <SoonCard
              icon={<IconGuides />}
              title="Home Finance Guides"
              desc="Plain-language explanations of Schedule A, SALT, AMT, and every deduction that affects homeowners."
            />
          </div>
        </div>
      </section>

      {/* ───────────────────────── CTA ────────────────────────────────────── */}
      <section style={{
        padding: "5rem 1.5rem",
        textAlign: "center",
        position: "relative",
        overflow: "hidden",
      }}>
        <div style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse 600px 400px at 50% 50%, rgba(200,168,75,0.04) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />
        <GrainOverlay />
        <div style={{ position: "relative", zIndex: 1 }}>
          <h2 style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: "clamp(2rem, 5vw, 3.25rem)",
            fontWeight: 500,
            color: "var(--text-primary)",
            lineHeight: 1.18,
            marginBottom: "1rem",
          }}>
            Know your number<br />before you sign.
          </h2>
          <p style={{
            fontSize: "0.9375rem",
            color: "var(--text-secondary)",
            marginBottom: "2rem",
            maxWidth: "380px",
            margin: "0 auto 2rem",
            lineHeight: 1.7,
          }}>
            Free, no sign-up required. Your data never leaves your browser.
          </p>
          <Link href="/calculator" className="btn-primary">
            Open the Calculator &rarr;
          </Link>
        </div>
      </section>

      {/* ───────────────────────── DISCLAIMER ────────────────────────────── */}
      <div style={{
        borderTop: "1px solid var(--border)",
        padding: "1.25rem 1.5rem",
        textAlign: "center",
      }}>
        <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", lineHeight: 1.65 }}>
          This calculator is for informational purposes only and does not constitute tax or financial advice.
          Always consult a qualified tax professional. Federal tax rules per OBBBA 2025; state tax rules vary.
        </p>
      </div>
    </div>
  );
}
