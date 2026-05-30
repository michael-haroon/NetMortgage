import type { Metadata } from "next";
import CalculatorClient from "../CalculatorClient";

export const metadata: Metadata = {
  title: "Net Mortgage Calculator — First-Time Home Buyer",
  description:
    "Calculate federal tax savings from mortgage interest, property tax, and PMI for first-time home buyers.",
};

export default function FirstHomeCalculatorPage() {
  return <CalculatorClient />;
}
