import type { Metadata } from "next";
import "./globals.css";
// import CookieBanner from "@/components/CookieBanner"; // re-enable when LLC is formed
import Link from "next/link";

export const metadata: Metadata = {
  title: "Net Mortgage Calculator",
  description:
    "Calculate your true net monthly housing cost after federal tax savings — mortgage interest, property tax, and PMI deductions included.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-gray-50 text-gray-900 antialiased">
        <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
          <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
            <Link href="/" className="font-bold text-blue-700 text-base tracking-tight">
              NetMortgage
            </Link>
            <nav className="flex gap-5 text-sm text-gray-600">
              <Link href="/calculator" className="hover:text-blue-600 font-medium">
                Calculator
              </Link>
              <Link href="/contact" className="hover:text-blue-600">
                About
              </Link>
              <Link href="/privacy" className="hover:text-blue-600">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-blue-600">
                Terms
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-white border-t border-gray-200 mt-auto">
          <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-500">
            <span>&copy; {new Date().getFullYear()} NetMortgage. For informational purposes only. Not tax advice.</span>
            <div className="flex gap-4">
              <Link href="/privacy" className="hover:text-blue-600">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-blue-600">Terms of Use</Link>
            </div>
          </div>
        </footer>

        {/* <CookieBanner /> — re-enable when LLC is formed and tracking is active */}
      </body>
    </html>
  );
}
