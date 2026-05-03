import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin — Leads" };

export default function AdminLeadsPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold mb-2">Lead Export</h1>
      <p className="text-sm text-gray-500 mb-6">
        Query the <code>/api/leads</code> endpoint directly with your <code>ADMIN_SECRET</code>.
      </p>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
        <h2 className="font-semibold text-gray-800">API Reference</h2>
        <pre className="bg-gray-900 text-green-300 text-xs rounded-xl p-4 overflow-x-auto">
{`# All events (most recent 500)
GET /api/leads?secret=<ADMIN_SECRET>

# Filter by event type
GET /api/leads?secret=<ADMIN_SECRET>&eventType=calculator_complete

# Filter by date (ISO 8601)
GET /api/leads?secret=<ADMIN_SECRET>&since=2025-01-01

# Pagination
GET /api/leads?secret=<ADMIN_SECRET>&limit=100&offset=0`}
        </pre>

        <h2 className="font-semibold text-gray-800 pt-2">Response shape</h2>
        <pre className="bg-gray-900 text-blue-300 text-xs rounded-xl p-4 overflow-x-auto">
{`{
  "total": 1234,
  "events": [
    {
      "id": 1,
      "anonymousId": "550e8400-...",
      "eventType": "calculator_complete",
      "payload": {
        "fileStatus": "married_filing_jointly",
        "loanAmount": 750000,
        "taxSavingsAnnualYr1": 8400,
        "effectiveMonthlyHousingCost": 4250.12
      },
      "ip": "203.0.113.42",
      "userAgent": "Mozilla/5.0 ...",
      "referrer": "https://google.com",
      "createdAt": "2025-03-07T08:19:32.000Z"
    }
  ]
}`}
        </pre>

        <p className="text-xs text-gray-400">
          Pass <code>x-admin-secret</code> header instead of query param in production to avoid
          secret appearing in server logs.
        </p>
      </div>
    </div>
  );
}
