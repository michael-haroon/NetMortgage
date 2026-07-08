import type { Metadata } from "next";
import CalculatorClient from "../../NetMortgage-secondHome/CalculatorClient";

export const metadata: Metadata = {
  title: "Second Home Prospective Buyer — Net Mortgage Calculator — FinVISTA",
  description:
    "Calculate your true net monthly cost after federal and state tax savings — buying a second home while owning one.",
};

export default function SecondHomeCalculatorPage() {
  return <CalculatorClient />;
}
