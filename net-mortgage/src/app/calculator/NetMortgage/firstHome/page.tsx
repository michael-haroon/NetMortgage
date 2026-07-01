import type { Metadata } from "next";
import CalculatorClient from "../../NetMortgage-firstHome/CalculatorClient";

export const metadata: Metadata = {
  title: "First Home Prospective Buyer — Net Mortgage Calculator — FinVISTA",
  description:
    "Calculate your true net monthly cost after federal and state tax savings — first-time home buyers.",
};

export default function FirstHomeCalculatorPage() {
  return <CalculatorClient />;
}
