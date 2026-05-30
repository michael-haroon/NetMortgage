import type { Metadata } from "next";
import CalculatorClientSecondHome from "./CalculatorClient";

export const metadata: Metadata = {
  title: "Net Mortgage Calculator – Second Home",
  description:
    "Calculate federal and state tax savings from mortgage interest, property tax, and PMI for second home buyers.",
};

export default function SecondHomeCalculatorPage() {
  return <CalculatorClientSecondHome />;
}
