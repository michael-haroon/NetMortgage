import type { Metadata } from "next";
import CalculatorClient from "./CalculatorClient";

export const metadata: Metadata = {
  title: "Net Mortgage Calculator — First-Time Home Buyer",
  description:
    "Calculate federal tax savings from mortgage interest, property tax (SALT), and PMI. See your true net monthly housing cost.",
};

export default function CalculatorPage() {
  return <CalculatorClient />;
}
