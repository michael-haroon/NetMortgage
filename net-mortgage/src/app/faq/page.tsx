import type { Metadata } from "next";
import FAQContent from "./FAQContent";

export const metadata: Metadata = {
  title: "Calculator FAQ — FinVISTA",
  description:
    "Answers to common questions about the FinVISTA Net Mortgage Payment Calculators and Refinance Calculator — inputs, tax savings, SALT cap, AMT, break-even analysis, and more.",
};

export default function FAQPage() {
  return <FAQContent />;
}
