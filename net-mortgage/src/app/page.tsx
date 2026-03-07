import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center">
      {/* Hero */}
      <section className="w-full bg-gradient-to-br from-blue-700 to-blue-900 text-white py-20 px-4 text-center">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-4">
          What is your home <span className="text-blue-200">actually</span> costing you?
        </h1>
        <p className="text-lg sm:text-xl text-blue-100 max-w-2xl mx-auto mb-8">
          Most mortgage calculators ignore the federal tax savings from homeownership.
          Ours don&apos;t. Enter your tax return numbers and loan details to see your
          real net monthly cost after deductions.
        </p>
        <Link
          href="/calculator"
          className="inline-block bg-white text-blue-800 font-bold px-8 py-3 rounded-full text-base shadow-lg hover:bg-blue-50 transition-colors"
        >
          Calculate My Net Payment &rarr;
        </Link>
      </section>

      {/* Feature cards */}
      <section className="max-w-5xl w-full mx-auto px-4 py-16 grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[
          {
            icon: "🏠",
            title: "Mortgage Interest Deduction",
            body: "Deductible on the first $750k of acquisition debt. We compute Year-1 interest for any loan amount, rate, and term.",
          },
          {
            icon: "🏛️",
            title: "SALT Cap (OBBBA 2025)",
            body: "The One Big Beautiful Bill raised the SALT cap to $40k with a 30% phase-down above $500k MAGI. We apply the exact formula.",
          },
          {
            icon: "🛡️",
            title: "PMI & AMT",
            body: "PMI deduction reinstated for 2026+ under OBBBA. AMT computed before and after the home purchase so you see the true picture.",
          },
        ].map(({ icon, title, body }) => (
          <div key={title} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="text-3xl mb-3">{icon}</div>
            <h3 className="font-bold text-gray-900 mb-2">{title}</h3>
            <p className="text-sm text-gray-600 leading-relaxed">{body}</p>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section className="w-full bg-white border-t border-gray-100 py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-center text-gray-900 mb-10">How it works</h2>
          <ol className="grid sm:grid-cols-3 gap-8">
            {[
              { step: "1", title: "Enter your tax info", desc: "Filing status, AGI, taxable income, and prior-year SALT — pulled from your 1040 and Schedule A." },
              { step: "2", title: "Enter your loan details", desc: "Loan amount, interest rate, term, PMI, and monthly property tax." },
              { step: "3", title: "See your net cost instantly", desc: "Results update as you type — no submit button. Includes an 'As of' date so you always know which tax year's rules are applied." },
            ].map(({ step, title, desc }) => (
              <li key={step} className="flex flex-col items-center text-center">
                <span className="w-10 h-10 rounded-full bg-blue-700 text-white font-bold flex items-center justify-center text-lg mb-3">
                  {step}
                </span>
                <h4 className="font-semibold text-gray-900 mb-1">{title}</h4>
                <p className="text-sm text-gray-500">{desc}</p>
              </li>
            ))}
          </ol>
          <div className="text-center mt-10">
            <Link
              href="/calculator"
              className="inline-block bg-blue-700 text-white font-semibold px-8 py-3 rounded-full hover:bg-blue-600 transition-colors"
            >
              Open Calculator
            </Link>
          </div>
        </div>
      </section>

      {/* Disclaimer */}
      <section className="max-w-4xl mx-auto px-4 py-8 text-center">
        <p className="text-xs text-gray-400">
          This calculator is for informational purposes only and does not constitute tax or financial advice.
          Always consult a qualified tax professional. Federal tax only; state tax savings coming soon.
        </p>
      </section>
    </div>
  );
}
