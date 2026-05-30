import type { Metadata } from "next";
import CalculatorClientCurrent from "./CalculatorClient";

export const metadata: Metadata = {
  title: "Net Mortgage Calculator — Current Home(s)",
  description:
    "Calculate mortgage interest, property tax, PMI, and tax savings for current homeowners with one or two homes.",
};

export default function CurrentCalculatorPage() {
  return <CalculatorClientCurrent />;
}
