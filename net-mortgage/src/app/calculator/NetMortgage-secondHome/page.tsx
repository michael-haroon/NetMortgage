import type { Metadata } from "next";
import CalculatorClientSecondHome from "./CalculatorClient";

export const metadata: Metadata = {
  title: "Second Home — Net Mortgage Calculator",
  description:
    "Calculate your true net monthly cost after federal and state tax savings — buying a second home while owning one.",
};

export default function SecondHomeCalculatorPage() {
  return <CalculatorClientSecondHome />;
}
