import type { Metadata } from "next";
import RefinanceCalculatorClient from "./CalculatorClient";

export const metadata: Metadata = {
  title: "Refinance Calculator — NetMortgage",
  description:
    "Compare your current mortgage against a potential refinance. Side-by-side monthly payments and full amortization schedules through payoff.",
};

export default function RefinanceCalculatorPage() {
  return <RefinanceCalculatorClient />;
}
