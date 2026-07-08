import type { Metadata } from "next";
import CalculatorClient from "../../NetMortgage-current/CalculatorClient";

export const metadata: Metadata = {
  title: "Current Homeowner — Net Mortgage Calculator — FinVISTA",
  description:
    "Calculate your true net monthly cost after federal and state tax savings — current homeowners with one or two homes.",
};

export default function CurrentHomeCalculatorPage() {
  return <CalculatorClient />;
}
