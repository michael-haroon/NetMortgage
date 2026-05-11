import type { Metadata } from "next";
import ContactForm from "./ContactForm";

export const metadata: Metadata = {
  title: "About & Contact",
  description: "Learn who built the Net Mortgage Calculator and get in touch.",
};

export default function ContactPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-12">

      {/* About section */}
      <section>
        <h1 className="text-3xl font-extrabold text-gray-900 mb-4">About this site</h1>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6">
          <p className="text-sm text-blue-800 leading-relaxed">
            <strong>This is an educational project, not a service.</strong> We do not provide
            tax advice, financial advice, or any professional services. All calculator results
            are estimates for informational purposes only. Always verify with a licensed tax
            professional before making financial decisions.
          </p>
        </div>

        <div className="prose prose-sm prose-gray">
          <p>
            This calculator was built by two people who got curious about a question most
            mortgage calculators ignore: <em>what does a home actually cost after you factor in
            the federal tax deductions?</em>
          </p>
          <p>
            One of us is a young adult learning about personal finance and homeownership for the
            first time. The other has been doing his own taxes for over 14 years — and has
            consistently come out ahead of friends who paid for professional tax services by simply
            taking the time to understand how the numbers work.
          </p>
          <p>
            We built this tool to make that understanding accessible. The math behind mortgage
            interest deductions, the SALT cap, AMT, and PMI is genuinely complicated — but it&apos;s
            not magic. We wanted a calculator that shows the real picture instead of hiding it
            behind a &ldquo;contact a lender&rdquo; button.
          </p>
          <p>
            This site is free, collects no personal data, and has no ads. It&apos;s just a tool
            we wanted to exist.
          </p>
        </div>
      </section>

      {/* Disclaimer */}
      <section className="bg-amber-50 border border-amber-200 rounded-xl p-5">
        <h2 className="text-sm font-bold text-amber-900 uppercase tracking-wide mb-2">Disclaimer</h2>
        <p className="text-sm text-amber-800 leading-relaxed">
          We are not licensed tax advisors, financial planners, accountants, or attorneys. Nothing
          on this site constitutes professional advice of any kind. Calculator outputs are estimates
          based on publicly available IRS rules and may not reflect your specific situation. Use
          this tool to build intuition — then confirm the numbers with a qualified professional
          before making any decisions.
        </p>
      </section>

      {/* Contact form */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Get in touch</h2>
        <p className="text-sm text-gray-500 mb-6">
          Found a bug, have a question, or just want to say hi? Send us a message.
          Your email is only used to reply and is never stored or shared.
        </p>
        <ContactForm />
      </section>

    </div>
  );
}
