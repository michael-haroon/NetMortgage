import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Methodology & Tax Sources — NetMortgage",
  description:
    "The exact tax codes, IRS publications, and legislation powering every NetMortgage calculation — with last-updated dates and official references.",
};

// ─── Data ─────────────────────────────────────────────────────────────────────

const FEDERAL_SOURCES = [
  {
    parameter: "Federal income tax brackets",
    years: "2025",
    value: "7 rates: 10% – 37%",
    authority: "IRS Rev. Proc. 2024-40",
    citation: "IRC § 1",
    lastUpdated: "Nov 2024",
    note: "Thresholds inflation-adjusted annually. 2025: single 10% bracket ends at $11,925.",
  },
  {
    parameter: "Federal income tax brackets",
    years: "2026",
    value: "7 rates: 10% – 37%",
    authority: "IRS Rev. Proc. 2025-32",
    citation: "IRC § 1",
    lastUpdated: "Nov 2025",
    note: "Rates unchanged; thresholds stepped up ~2%. 2026: single 10% bracket ends at $12,400.",
  },
  {
    parameter: "Standard deduction",
    years: "2025",
    value: "Single $15,750 · MFJ $31,500 · HOH $23,625",
    authority: "One Big Beautiful Bill Act § 70101 (OBBBA, signed 2025-07-04)",
    citation: "IRC § 63(c)",
    lastUpdated: "Jul 2025",
    note: "OBBBA retroactively raised the 2025 amounts above the Rev. Proc. 2024-40 baseline of $15,000 / $30,000 / $22,500.",
  },
  {
    parameter: "Standard deduction",
    years: "2026",
    value: "Single $16,100 · MFJ $32,200 · HOH $24,150",
    authority: "IRS Rev. Proc. 2025-32",
    citation: "IRC § 63(c)",
    lastUpdated: "Nov 2025",
    note: null,
  },
  {
    parameter: "SALT deduction cap",
    years: "2025–2029",
    value: "$40,000 (MFJ/Single/HOH) · $20,000 (MFS); 30% phase-down above $500k MAGI; 1% annual growth; reverts to $10k in 2030",
    authority: "OBBBA § 70201",
    citation: "IRC § 164(b)(6)",
    lastUpdated: "Jul 2025",
    note: "Pre-OBBBA cap was $10,000 (TCJA 2017). Phase-down: every dollar of MAGI above $500k reduces the cap by $0.30, floored at $10k.",
  },
  {
    parameter: "Mortgage interest deduction limit",
    years: "2025–2026",
    value: "$750,000 acquisition debt ($375,000 for MFS)",
    authority: "Tax Cuts and Jobs Act of 2017",
    citation: "IRC § 163(h)(3)(B)",
    lastUpdated: "Jan 2018",
    note: "Applies to loans originated after Dec 15, 2017. Pre-TCJA limit was $1M.",
  },
  {
    parameter: "PMI deduction",
    years: "2025",
    value: "Not available (deduction lapsed)",
    authority: "OBBBA § 70203",
    citation: "IRC § 163(h)(3)(E)",
    lastUpdated: "Jul 2025",
    note: "OBBBA reinstated the deduction effective tax year 2026. It had lapsed after 2021.",
  },
  {
    parameter: "PMI deduction",
    years: "2026",
    value: "Full deduction up to AGI $100,000; linear phase-out to $110,000 (MFS: $50k/$55k)",
    authority: "OBBBA § 70203",
    citation: "IRC § 163(h)(3)(E)",
    lastUpdated: "Jul 2025",
    note: null,
  },
  {
    parameter: "AMT exemption",
    years: "2025",
    value: "Single $88,100 · MFJ $137,000",
    authority: "IRS Rev. Proc. 2024-40",
    citation: "IRC § 55(d)",
    lastUpdated: "Nov 2024",
    note: "Phase-out begins at $626,350 (single) / $1,252,700 (MFJ) at 25% rate.",
  },
  {
    parameter: "AMT exemption & phaseout",
    years: "2026",
    value: "Single $90,100 · MFJ $140,200; phaseout starts $500k (single) / $1M (MFJ) at 50% rate",
    authority: "IRS Rev. Proc. 2025-32 + OBBBA",
    citation: "IRC § 55(d)",
    lastUpdated: "Nov 2025",
    note: "Critical OBBBA change: phaseout thresholds compressed and rate doubled (25% → 50%). The exemption now disappears twice as fast for high earners.",
  },
  {
    parameter: "AMT rates",
    years: "2025–2026",
    value: "26% up to threshold · 28% above",
    authority: "IRS Rev. Proc. 2024-40 / 2025-32",
    citation: "IRC § 55(b)",
    lastUpdated: "Nov 2024",
    note: "2025 threshold: $239,100. 2026 threshold: $244,500.",
  },
];

const STATE_SOURCES = [
  {
    state: "All states (base)",
    parameter: "Income tax brackets",
    coverage: "50 states + DC",
    authority: "State revenue department publications",
    lastUpdated: "Jan 2025",
    note: "Each state's brackets are encoded directly. 7 states have no income tax (AK, FL, NV, SD, TN, TX, WY).",
  },
  {
    state: "Montana (MT)",
    parameter: "Income tax brackets",
    coverage: "2026",
    authority: "MT Dept. of Revenue 2026 Withholding Tables",
    lastUpdated: "Jan 2026",
    note: "Simplified from 7 brackets (top 6.1%) to 3 brackets: 0% / 4.7% / 5.9%. Zero-rate band reflects MT standard deduction baked into withholding.",
  },
  {
    state: "Nebraska (NE)",
    parameter: "Income tax brackets",
    coverage: "2026",
    authority: "NE Dept. of Revenue — LB 754 phase-down schedule",
    lastUpdated: "Jan 2026",
    note: "Top rate reduced from 6.84% → 4.6% as part of the LB 754 multi-year reduction. Prior code had an outdated 8.4% top rate.",
  },
  {
    state: "Oklahoma (OK)",
    parameter: "Income tax brackets",
    coverage: "2026",
    authority: "OK Tax Commission 2026 withholding tables",
    lastUpdated: "Jan 2026",
    note: "Top rate reduced from 5.5% → 4.5%; structure simplified from 6 to 4 brackets.",
  },
  {
    state: "California (CA)",
    parameter: "AMT",
    coverage: "2025",
    authority: "CA FTB — CA Form 3510",
    lastUpdated: "Jan 2025",
    note: "CA has its own AMT at 7% with separate exemptions ($92,749 single / $123,667 MFJ) and phaseout thresholds.",
  },
  {
    state: "California (CA)",
    parameter: "Mortgage interest limit",
    coverage: "2025–2026",
    authority: "CA Revenue & Taxation Code § 17220",
    lastUpdated: "Jan 2025",
    note: "CA allows interest on up to $1,000,000 of acquisition debt ($500k MFS) — higher than the federal $750k limit.",
  },
];

const CALCULATION_SOURCES = [
  {
    module: "SALT cap logic",
    description: "OBBBA phase-down: 30% reduction on MAGI above threshold; 1% annual cap growth 2026–2029; reverts to $10k floor in 2030",
    codeFile: "src/lib/calculations.ts → saltCapObbba()",
    authority: "OBBBA § 70201; IRC § 164(b)(6)",
  },
  {
    module: "Mortgage interest deductibility",
    description: "Year-1 interest computed by full amortization schedule; pro-rated if loan > $750k acquisition debt cap",
    codeFile: "src/lib/calculations.ts → loanInterestDeductible()",
    authority: "IRC § 163(h)(3)(B); IRS Pub. 936",
  },
  {
    module: "Property tax deduction",
    description: "Limited to remaining SALT bucket after state income tax and personal property tax are applied",
    codeFile: "src/lib/calculations.ts → propTaxDeduction()",
    authority: "IRC § 164(a)(1), (b)(6)",
  },
  {
    module: "PMI deduction",
    description: "Linear phase-out between $100k (full) and $110k (zero) AGI; unavailable before 2026",
    codeFile: "src/lib/calculations.ts → pmiDeduction()",
    authority: "OBBBA § 70203; IRC § 163(h)(3)(E)",
  },
  {
    module: "Federal AMT",
    description: "AMTI computed, exemption phased out per year-specific rate, tentative minimum tax at 26%/28%; actual tax = max(regular, AMT)",
    codeFile: "src/lib/calculations.ts → computeAmt()",
    authority: "IRC §§ 55–57; IRS Form 6251",
  },
  {
    module: "Federal bracket tax",
    description: "Standard marginal progression using year-specific brackets from federal-tax-parameters.ts",
    codeFile: "src/lib/calculations.ts → calculateFederalTax()",
    authority: "IRC § 1",
  },
  {
    module: "State income tax",
    description: "State bracket progression using state-specific parameters; state homeowner deductions applied separately",
    codeFile: "src/lib/calculations.ts → calculateStateIncomeTax()",
    authority: "Individual state revenue codes",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Tag({ children, color = "accent" }: { children: React.ReactNode; color?: "accent" | "green" | "blue" | "muted" }) {
  const colors: Record<string, React.CSSProperties> = {
    accent: { background: "var(--accent-dim)", color: "var(--accent)", border: "1px solid rgba(200,168,75,0.2)" },
    green:  { background: "var(--green-dim)",  color: "var(--green)",  border: "1px solid rgba(82,201,138,0.2)" },
    blue:   { background: "var(--blue-dim)",   color: "var(--blue)",   border: "1px solid rgba(107,156,240,0.2)" },
    muted:  { background: "transparent",       color: "var(--text-muted)", border: "1px solid var(--border)" },
  };
  return (
    <span style={{
      ...colors[color],
      fontSize: "0.68rem",
      fontWeight: 600,
      letterSpacing: "0.06em",
      textTransform: "uppercase",
      padding: "0.2rem 0.5rem",
      borderRadius: "4px",
      whiteSpace: "nowrap",
    }}>{children}</span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p style={{
      fontSize: "0.68rem",
      fontWeight: 600,
      letterSpacing: "0.14em",
      textTransform: "uppercase",
      color: "var(--accent)",
      marginBottom: "0.6rem",
    }}>{children}</p>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{
      fontFamily: "'Cormorant Garamond', Georgia, serif",
      fontSize: "1.75rem",
      fontWeight: 500,
      color: "var(--text-primary)",
      lineHeight: 1.2,
      marginBottom: "0.75rem",
    }}>{children}</h2>
  );
}

function Divider() {
  return <div style={{ height: "1px", background: "var(--border)", margin: "3rem 0" }} />;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MethodologyPage() {
  return (
    <div style={{ maxWidth: "860px", margin: "0 auto", padding: "4rem 1.5rem 6rem" }}>

      {/* Header */}
      <section style={{ marginBottom: "3rem" }}>
        <SectionLabel>Methodology & Sources</SectionLabel>
        <h1 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "clamp(2rem, 5vw, 2.75rem)",
          fontWeight: 500,
          color: "var(--text-primary)",
          lineHeight: 1.15,
          marginBottom: "1.25rem",
        }}>
          What tax codes power<br />this calculator.
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--text-secondary)", lineHeight: 1.8, maxWidth: "600px" }}>
          Every number this calculator produces traces back to a specific IRC section,
          IRS revenue procedure, or enacted legislation. This page documents each
          parameter, its source authority, and when we last updated it.
        </p>

        {/* Last updated strip */}
        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.75rem",
          marginTop: "1.75rem",
          alignItems: "center",
        }}>
          <Tag color="green">Federal 2025 — Jul 2025</Tag>
          <Tag color="green">Federal 2026 — Nov 2025</Tag>
          <Tag color="blue">MT / NE / OK — Jan 2026</Tag>
          <Tag color="muted">49 other states — Jan 2025</Tag>
        </div>
      </section>

      <Divider />

      {/* Federal parameters table */}
      <section style={{ marginBottom: "3rem" }}>
        <SectionLabel>Federal Tax Parameters</SectionLabel>
        <SectionTitle>IRS revenue procedures &amp; enacted legislation</SectionTitle>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.75, marginBottom: "1.75rem" }}>
          Federal parameters live in{" "}
          <code style={{ fontSize: "0.8rem", background: "var(--bg-card-2)", padding: "0.1rem 0.35rem", borderRadius: "4px", color: "var(--accent)" }}>
            src/lib/federal-tax-parameters.ts
          </code>
          {" "}— a single registry keyed by tax year. The calculator calls{" "}
          <code style={{ fontSize: "0.8rem", background: "var(--bg-card-2)", padding: "0.1rem 0.35rem", borderRadius: "4px", color: "var(--accent)" }}>
            getTaxParams(year)
          </code>{" "}
          on every keystroke, so switching the tax year dropdown instantly picks up the correct set.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {FEDERAL_SOURCES.map((row, i) => (
            <div key={i} style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "10px",
              padding: "1.1rem 1.25rem",
            }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-primary)" }}>
                    {row.parameter}
                  </span>
                  <Tag color="muted">{row.years}</Tag>
                </div>
                <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                  Updated {row.lastUpdated}
                </span>
              </div>
              <p style={{ fontSize: "0.8125rem", color: "var(--accent)", fontWeight: 500, marginBottom: "0.35rem" }}>
                {row.value}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem 1rem", marginBottom: row.note ? "0.5rem" : 0 }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  <span style={{ color: "var(--text-secondary)" }}>Authority:</span>{" "}{row.authority}
                </span>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  <span style={{ color: "var(--text-secondary)" }}>Citation:</span>{" "}{row.citation}
                </span>
              </div>
              {row.note && (
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", lineHeight: 1.6, borderTop: "1px solid var(--border)", paddingTop: "0.5rem", marginTop: "0.25rem" }}>
                  {row.note}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <Divider />

      {/* State parameters */}
      <section style={{ marginBottom: "3rem" }}>
        <SectionLabel>State Tax Parameters</SectionLabel>
        <SectionTitle>50-state bracket database</SectionTitle>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.75, marginBottom: "1.75rem" }}>
          State parameters live in{" "}
          <code style={{ fontSize: "0.8rem", background: "var(--bg-card-2)", padding: "0.1rem 0.35rem", borderRadius: "4px", color: "var(--accent)" }}>
            src/lib/state-tax-parameters.ts
          </code>
          . States are encoded individually — no external API is called at runtime. The entries below
          highlight states with notable recent changes or non-standard rules.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {STATE_SOURCES.map((row, i) => (
            <div key={i} style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "10px",
              padding: "1.1rem 1.25rem",
            }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-primary)" }}>
                    {row.state}
                  </span>
                  <Tag color="muted">{row.parameter}</Tag>
                  <Tag color="muted">{row.coverage}</Tag>
                </div>
                <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                  Updated {row.lastUpdated}
                </span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem 1rem", marginBottom: row.note ? "0.5rem" : 0 }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  <span style={{ color: "var(--text-secondary)" }}>Authority:</span>{" "}{row.authority}
                </span>
              </div>
              {row.note && (
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", lineHeight: 1.6, borderTop: "1px solid var(--border)", paddingTop: "0.5rem", marginTop: "0.25rem" }}>
                  {row.note}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <Divider />

      {/* Calculation modules */}
      <section style={{ marginBottom: "3rem" }}>
        <SectionLabel>Calculation Engine</SectionLabel>
        <SectionTitle>How each module works</SectionTitle>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.75, marginBottom: "1.75rem" }}>
          All calculation logic is pure TypeScript with no side effects. The pipeline runs on every
          input change — there is no submit button and no server round-trip for calculations.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {CALCULATION_SOURCES.map((row, i) => (
            <div key={i} style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "10px",
              padding: "1.1rem 1.25rem",
            }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem", marginBottom: "0.45rem" }}>
                <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-primary)" }}>
                  {row.module}
                </span>
              </div>
              <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", lineHeight: 1.65, marginBottom: "0.5rem" }}>
                {row.description}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem 1.25rem" }}>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontFamily: "monospace" }}>
                  {row.codeFile}
                </span>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                  {row.authority}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Divider />

      {/* Official reference links */}
      <section style={{ marginBottom: "3rem" }}>
        <SectionLabel>Official References</SectionLabel>
        <SectionTitle>Primary sources</SectionTitle>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: "0.75rem",
        }}>
          {[
            {
              label: "IRS Rev. Proc. 2024-40",
              desc: "2025 inflation adjustments — brackets, AMT, standard deduction baselines",
              url: "https://www.irs.gov/pub/irs-drop/rp-24-40.pdf",
            },
            {
              label: "IRS Rev. Proc. 2025-32",
              desc: "2026 inflation adjustments — brackets, AMT, standard deduction final values",
              url: "https://www.irs.gov/pub/irs-drop/rp-25-32.pdf",
            },
            {
              label: "One Big Beautiful Bill Act (OBBBA)",
              desc: "Signed 2025-07-04 — SALT, PMI reinstatement, AMT restructure, std deduction increases",
              url: "https://www.congress.gov/bill/119th-congress/house-bill/1/text",
            },
            {
              label: "IRC § 163(h) — Mortgage interest",
              desc: "Qualified residence interest and acquisition debt limits",
              url: "https://www.law.cornell.edu/uscode/text/26/163",
            },
            {
              label: "IRC § 164(b)(6) — SALT cap",
              desc: "State and local tax deduction limitation",
              url: "https://www.law.cornell.edu/uscode/text/26/164",
            },
            {
              label: "IRC §§ 55–57 — AMT",
              desc: "Alternative minimum tax computation, exemption, and preferences",
              url: "https://www.law.cornell.edu/uscode/text/26/55",
            },
            {
              label: "IRS Form 6251",
              desc: "AMT computation worksheet — mirrors our AMT calculation logic",
              url: "https://www.irs.gov/forms-pubs/about-form-6251",
            },
            {
              label: "IRS Publication 936",
              desc: "Home mortgage interest deduction — amortisation and debt limit rules",
              url: "https://www.irs.gov/publications/p936",
            },
          ].map((ref, i) => (
            <a
              key={i}
              href={ref.url}
              target="_blank"
              rel="noopener noreferrer"
              className="calc-card"
              style={{ display: "block", textDecoration: "none", padding: "1rem 1.125rem" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem", marginBottom: "0.35rem" }}>
                <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.3 }}>
                  {ref.label}
                </span>
                <svg width="11" height="11" viewBox="0 0 11 11" fill="none" style={{ flexShrink: 0, marginTop: "2px" }}>
                  <path d="M1 10L10 1M10 1H3M10 1V8" stroke="var(--text-muted)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", lineHeight: 1.55, margin: 0 }}>
                {ref.desc}
              </p>
            </a>
          ))}
        </div>
      </section>

      <Divider />

      {/* Disclaimer */}
      <section>
        <div style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-accent)",
          borderRadius: "10px",
          padding: "1.25rem 1.5rem",
        }}>
          <p style={{
            fontSize: "0.68rem",
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--text-muted)",
            marginBottom: "0.5rem",
          }}>Disclaimer</p>
          <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.75, margin: 0 }}>
            This page documents our sources and methodology. It does not constitute tax advice.
            Tax law is complex and fact-specific — calculator outputs are estimates for educational
            purposes. Always verify with a licensed CPA or tax attorney before making financial
            decisions. If you spot an error or an out-of-date value,{" "}
            <Link href="/contact" style={{ color: "var(--accent)", textDecoration: "none" }}>
              let us know
            </Link>.
          </p>
        </div>
      </section>

    </div>
  );
}
