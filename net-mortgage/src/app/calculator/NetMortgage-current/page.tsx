import type { Metadata } from "next";
import CalculatorClientCurrent from "./CalculatorClient";

export const metadata: Metadata = {
  title: "Current Homeowner — Net Mortgage Calculator",
  description:
    "Calculate your true net monthly cost after federal and state tax savings — current homeowners with one or two homes.",
};

export default function CurrentCalculatorPage() {
  return <CalculatorClientCurrent />;
}
