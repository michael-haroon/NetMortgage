import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Mortgage Calculator — NetMortgage",
  description: "Choose the calculator that matches your homeownership situation.",
};

export default function CalculatorPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-16">
      <div className="mb-10 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-700">Net Mortgage Calculator</p>
        <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold text-gray-900">Choose your calculator</h1>
        <p className="mt-3 text-sm text-gray-500 max-w-2xl mx-auto">
          Select the calculator that best fits your situation: first-time home buyer or current homeowner with one or more existing properties.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/calculator/NetMortgage-firstHome"
          className="group block rounded-3xl border border-gray-200 bg-white p-8 shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="text-sm text-blue-700 font-semibold uppercase tracking-widest">First Home</div>
          <h2 className="mt-4 text-2xl font-bold text-gray-900">First-Time Home Buyer</h2>
          <p className="mt-3 text-sm text-gray-500 leading-relaxed">
            Use this calculator if you are buying your first (or only) home and want to estimate Year 1 mortgage tax savings.
          </p>
          <div className="mt-6 text-sm font-semibold text-blue-700 group-hover:text-blue-900">Open NetMortgage-firstHome calculator →</div>
        </Link>

        <Link
          href="/calculator/NetMortgage-current"
          className="group block rounded-3xl border border-gray-200 bg-white p-8 shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="text-sm text-blue-700 font-semibold uppercase tracking-widest">Current Home(s)</div>
          <h2 className="mt-4 text-2xl font-bold text-gray-900">Current Homeowner Calculator</h2>
          <p className="mt-3 text-sm text-gray-500 leading-relaxed">
            Use this calculator for current homeowners with one or two homes to estimate interest, property tax, and PMI deductions.
          </p>
          <div className="mt-6 text-sm font-semibold text-blue-700 group-hover:text-blue-900">Open NetMortgage-current calculator →</div>
        </Link>

        <Link
          href="/calculator/NetMortgage-secondHome"
          className="group block rounded-3xl border border-gray-200 bg-white p-8 shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="text-sm text-blue-700 font-semibold uppercase tracking-widest">Second Home</div>
          <h2 className="mt-4 text-2xl font-bold text-gray-900">Second Home Buyer</h2>
          <p className="mt-3 text-sm text-gray-500 leading-relaxed">
            Use this calculator if you currently own a home and are buying a second one — estimates combined mortgage interest, property tax, and PMI deductions.
          </p>
          <div className="mt-6 text-sm font-semibold text-blue-700 group-hover:text-blue-900">Open NetMortgage-secondHome calculator →</div>
        </Link>
      </div>
    </div>
  );
}
