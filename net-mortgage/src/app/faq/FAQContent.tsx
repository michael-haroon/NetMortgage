"use client";

import { useState } from "react";
import Link from "next/link";

type FAQItem = { q: string; a: string };
type FAQSection = { id: string; title: string; subtitle?: string; href: string; linkLabel: string; items: FAQItem[] };

function AccordionItem({ q, a }: FAQItem) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: "1px solid var(--border)" }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: "100%", textAlign: "left", background: "none", border: "none",
          cursor: "pointer", padding: "1.125rem 0",
          display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1.5rem",
        }}
      >
        <span style={{
          fontSize: "0.9375rem", fontWeight: 600, lineHeight: 1.55, transition: "color 0.15s",
          color: open ? "var(--text-primary)" : "var(--text-secondary)",
        }}>{q}</span>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{
          flexShrink: 0, marginTop: "3px", color: "var(--accent)",
          transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s",
        }}>
          <path d="M2 5l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      {open && (
        <div style={{ paddingBottom: "1.25rem", fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.85 }}>
          {a}
        </div>
      )}
    </div>
  );
}

const NET_MORTGAGE_ITEMS: FAQItem[] = [
  {
    q: "Where do I find the numbers the calculator asks for?",
    a: "Tax inputs are mostly found on your federal tax return — Form 1040 (The help button next to each input provides guidance on where to find the required information on that form). Loan details for existing mortage loans can be found on your year-end Mortgage Interest Statement (Form 1098). Property tax information appears on your property tax bill. Insurance figures are obtained from your homeowner insurance policy documents. Note that if you have an impound mortgage account (i.e., taxes and insurance are included in your monthly mortgage payment), the property tax and insurance figures will also be reflected on your Form 1098.",
  },
  {
    q: "Do I need to file a Schedule A (itemized deductions) to use these calculators?",
    a: "No. The calculator works for both itemizers and standard deduction filers. It will automatically determine whether your mortgage and property tax deductions push you above the standard deduction threshold, and compute your tax savings accordingly. If itemizing does not benefit you, it will reflect $0 in incremental tax savings.",
  },
  {
    q: "What is AGI and where do I find it on my tax return?",
    a: "AGI stands for Adjusted Gross Income and appears on Line 11 of Form 1040. It is your total gross income minus above-the-line deductions such as student loan interest, IRA contributions, and self-employment taxes. AGI is used to determine eligibility for certain deductions and to compute SALT cap phase-downs.",
  },
  {
    q: "What is Federal Taxable Income?",
    a: "Federal Taxable Income is on Line 15 of Form 1040. It is your AGI minus either your standard deduction or your total itemized deductions — whichever is larger. Your federal income tax is computed from this number using the applicable brackets for your filing status.",
  },
  {
    q: "What does \"Did you itemize deductions?\" mean?",
    a: "If your tax return includes a Schedule A, you itemized. If Line 12 of Form 1040 matches the standard deduction for your filing status (e.g., $30,000 for Married Filing Jointly in 2025), you took the standard deduction. Most tax software summaries will state directly which option was used.",
  },
  {
    q: "What is the SALT cap and how does it affect my results?",
    a: "SALT stands for State and Local Taxes. Federal law caps the combined deduction for state/local income taxes and property taxes paid. Under the One Big Beautiful Bill Act (OBBBA 2025), this cap is $40,000 for most taxpayers, but it phases down for higher-income filers (above approximately $500,000 AGI). The calculator applies the exact statutory formula, which can significantly reduce tax savings for higher-income homeowners in high-tax states.",
  },
  {
    q: "What is the Alternative Minimum Tax (AMT) and do I need to worry about it?",
    a: "AMT is a parallel tax calculation that limits certain deductions — including SALT — for taxpayers who would otherwise pay little tax due to large deductions. Most taxpayers are not subject to AMT. If Form 6251 appears in your tax return, or your tax software flagged an AMT liability, enter 'Yes' in the calculator. Otherwise, enter 'No'.",
  },
  {
    q: "Why does my state of residence matter?",
    a: "Most states with an income tax allow a mortgage interest deduction on state returns, but the rules differ from the federal rules — different brackets, different caps, and some states do not conform to the federal SALT cap. The calculator applies your specific state's rates and deduction rules, computing state-level tax savings separately from federal savings.",
  },
  {
    q: "What is PMI and should I include it?",
    a: "Private Mortgage Insurance (PMI) is required by most lenders when the down payment is less than 20% of the home value. Under current law (OBBBA 2025), PMI premiums are deductible for certain income levels starting with tax year 2026. Enter your monthly PMI premium if your lender charges one — it is typically listed on your loan estimate or mortgage statement.",
  },
  {
    q: "What does \"Net Mortgage Payment\" mean?",
    a: "Net Mortgage Payment is a term coined by FinVISTA. It equals your total monthly housing cost — principal, interest, property taxes, PMI, and home insurance — minus the estimated monthly income tax savings generated by owning the home. It represents the true effective monthly cost of homeownership after tax benefits.",
  },
  {
    q: "Why are federal and state tax savings shown separately?",
    a: "Because federal and state tax codes treat mortgage interest and property tax deductions differently — different brackets, different SALT caps, and some states allow itemized deductions while others do not. Showing them separately lets you see precisely where each dollar of savings originates.",
  },
  {
    q: "Why might my tax savings show as $0?",
    a: "This happens when your total itemized deductions — mortgage interest, property taxes, and any other Schedule A items — do not exceed your standard deduction. In that case, the mortgage does not change your tax bill and your Net Mortgage Payment equals your gross PITI payment. This is most common for lower-balance loans, lower-rate situations, or taxpayers with few other deductions.",
  },
  {
    q: "Why are tax savings labeled \"averaged over Yr 1\"?",
    a: "Mortgage interest payments are not constant — they follow an amortization schedule where a larger share of each payment goes toward interest in the early years and progressively more goes toward principal over time. Because deductible mortgage interest is highest in Year 1 and declines each subsequent year, tax savings also decline as the loan matures. The calculator computes total deductible interest for the first full year of the loan and divides by 12 to arrive at a representative monthly figure, labeled \"averaged over Yr 1\" to be transparent about this methodology. In practice, however, the month-to-month decrease in interest paid is very small — particularly in the early years of a standard 30-year loan — so Year 1 remains a reliable approximation for near-term years as well. Beyond the amortization effect, tax brackets are adjusted annually for inflation and tax laws themselves change from time to time (as illustrated by the OBBBA 2025 reforms). These changes make projections into Year 2 and beyond inherently uncertain regardless of amortization, so anchoring to Year 1 provides a meaningful and honest baseline without overstating the precision of longer-range estimates.",
  },
  {
    q: "Are these results exact?",
    a: "No — they are informed estimates. The calculator applies current tax law and your reported financial data to approximate tax savings, but your actual outcome depends on your complete tax picture, including income changes, other deductions, and items not captured here. Always verify results with a certified tax professional before making financial decisions.",
  },
  {
    q: "Which tax year should I select?",
    a: "Select the year that best matches your situation. Use the current year (2025 or 2026) if you are planning a future purchase and want to project savings. Use the most recent year you filed if you are analyzing an existing mortgage. The calculator applies the correct brackets, standard deduction amounts, and SALT cap rules for the year selected.",
  },
];

const REFINANCE_ITEMS: FAQItem[] = [
  {
    q: "What is the Refinance Calculator for?",
    a: "The Refinance Calculator helps you determine whether replacing your current mortgage with a new loan at a different rate or term makes financial sense. It computes the monthly payment difference, estimates the income tax impact of the change, identifies the break-even point, and provides a full amortization comparison so you can see total interest paid under each scenario.",
  },
  {
    q: "What inputs do I need?",
    a: "You will need: (1) current mortgage details — remaining balance, current interest rate, and remaining term in months; (2) proposed new loan details — new interest rate, new loan term, and estimated closing costs; and (3) your tax situation — filing status, AGI, federal taxable income, state of residence, and whether you currently itemize deductions.",
  },
  {
    q: "What is the break-even point and how do I use it?",
    a: "The break-even point is the number of months it takes for your cumulative monthly payment savings to equal the upfront closing costs of the refinance. If you plan to remain in the home — or keep the loan — longer than the break-even period, refinancing generally improves your financial position. If you expect to move or pay off the loan before break-even, the refinance may not recoup its costs.",
  },
  {
    q: "What does the amortization schedule show?",
    a: "The amortization schedule is a month-by-month breakdown of principal repayment, interest paid, and remaining balance for both your current loan and the proposed refinanced loan. It allows you to compare the total interest paid under each scenario through the respective payoff dates — a key data point when evaluating whether a lower monthly payment is worth a longer term.",
  },
  {
    q: "Does refinancing affect my income tax deductions?",
    a: "Yes. When you refinance, your deductible mortgage interest changes — you typically pay more interest in the early years of a new loan. If you extend your term (e.g., restart a 30-year loan), total deductible interest over the life of the loan increases. The calculator applies your marginal tax rates to the projected interest payments under both scenarios, giving you an after-tax comparison rather than a simple payment comparison.",
  },
  {
    q: "Why does my tax situation matter for the refinance analysis?",
    a: "Your marginal federal and state tax rates determine how much of your mortgage interest deduction translates into real savings. A taxpayer in the 32% federal bracket saves $0.32 per dollar of deductible interest; one in the 12% bracket saves $0.12. Ignoring this difference can materially overstate or understate the true benefit of refinancing, especially for higher-income borrowers.",
  },
  {
    q: "What is the difference between a rate-and-term refinance and a cash-out refinance?",
    a: "A rate-and-term refinance changes your interest rate and/or loan term without increasing your principal balance. A cash-out refinance increases the loan balance to extract home equity as cash. The Refinance Calculator is designed for rate-and-term scenarios. For cash-out refinances, the tax treatment of interest on the incremental borrowed amount may differ — consult a tax professional.",
  },
  {
    q: "What if my new loan has a longer term than my remaining current term?",
    a: "Extending your loan term lowers your monthly payment but increases total interest paid over the life of the loan. The amortization comparison makes this tradeoff explicit — compare the \"Total Interest Paid\" figures for each scenario to understand the long-term cost of a lower monthly payment. A lower break-even does not necessarily mean a refinance is cost-efficient over the full life of the loan.",
  },
  {
    q: "What are typical closing costs for a refinance?",
    a: "Refinance closing costs typically total 2–5% of the new loan amount and include loan origination fees, appraisal, title insurance, and prepaid interest. Your lender is required to provide a Loan Estimate within three business days of application, which itemizes all expected costs. Enter this total in the calculator to get an accurate break-even analysis.",
  },
  {
    q: "Are the refinance results exact?",
    a: "No. Results are estimates based on your inputs and current tax law. Actual closing costs, interest payments, and tax outcomes will vary depending on your lender, credit profile, and complete tax picture. The calculator is designed to provide a directionally accurate side-by-side comparison to inform your decision — not to replace advice from a mortgage professional or certified tax advisor.",
  },
];

const SECTIONS: FAQSection[] = [
  {
    id: "net-mortgage",
    title: "Net Mortgage Payment Calculators",
    subtitle: "First Home Buyer · Second Home Buyer · Current Homeowner",
    href: "/calculator/NetMortgage",
    linkLabel: "Open the Net Mortgage Calculator →",
    items: NET_MORTGAGE_ITEMS,
  },
  {
    id: "refinance",
    title: "Refinance Calculator",
    href: "/calculator/Refinance",
    linkLabel: "Open the Refinance Calculator →",
    items: REFINANCE_ITEMS,
  },
];

export default function FAQContent() {
  return (
    <div style={{ maxWidth: "760px", margin: "0 auto", padding: "4rem 1.5rem" }}>

      {/* Page header */}
      <section style={{ marginBottom: "4rem" }}>
        <p style={{
          fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.12em",
          textTransform: "uppercase", color: "var(--accent)", marginBottom: "0.75rem",
        }}>Frequently Asked Questions</p>
        <h1 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "2.5rem", fontWeight: 500, color: "var(--text-primary)",
          lineHeight: 1.18, marginBottom: "1rem",
        }}>Calculator FAQ</h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--text-secondary)", lineHeight: 1.75, maxWidth: "520px" }}>
          Common questions about the Net Mortgage Payment Calculators and the Refinance Calculator.
        </p>
      </section>

      {/* FAQ Sections */}
      <div style={{ display: "flex", flexDirection: "column", gap: "4.5rem" }}>
        {SECTIONS.map(({ id, title, subtitle, href, linkLabel, items }) => (
          <section key={id}>

            {/* Section header */}
            <div style={{ borderLeft: "3px solid var(--accent)", paddingLeft: "1rem", marginBottom: "2rem" }}>
              <h2 style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "1.75rem", fontWeight: 600, color: "var(--text-primary)",
                marginBottom: subtitle ? "0.3rem" : 0, lineHeight: 1.2,
              }}>{title}</h2>
              {subtitle && (
                <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginTop: "0.1rem" }}>{subtitle}</p>
              )}
            </div>

            {/* Accordion */}
            <div style={{ borderTop: "1px solid var(--border)" }}>
              {items.map((item, i) => (
                <AccordionItem key={i} q={item.q} a={item.a} />
              ))}
            </div>

            {/* Link to calculator */}
            <div style={{ marginTop: "1.75rem" }}>
              <Link href={href} className="btn-ghost" style={{ display: "inline-block", fontSize: "0.875rem" }}>
                {linkLabel}
              </Link>
            </div>
          </section>
        ))}
      </div>

    </div>
  );
}
