>[!WARNING]
> Set DATABASE_URL as a Vercel environment variable pointing to Neon, Supabase, or Railway.
# My Financial Sidekick (formerly NetMortgage)

A Next.js 16 (App Router) TypeScript app that computes a first-time home buyer's
**true net monthly housing cost** after federal tax savings.

---

## What it calculates

| Deduction | Source |
|---|---|
| Mortgage interest (Year 1) | IRC § 163(h); $750k / $375k MFS cap |
| Property tax (SALT) | IRC § 164(b)(6); OBBBA § 70201 raised cap to $40k with 30% phase-down |
| PMI | IRC § 163(h)(3)(E); reinstated by OBBBA § 70203 for 2026+ |
| AMT before & after house | IRC §§ 55-57; IRS Form 6251 |
| Federal income tax | IRC § 1; IRS Rev. Proc. 2024-40 (2025 brackets) |

All parameters live in **`src/lib/federal-tax-parameters.ts`** — one file to update when new
IRS guidance is published.

---

## Stack

- **Framework:** Next.js 16 (App Router), TypeScript
- **Styling:** Tailwind CSS v4 + `@tailwindcss/typography`
- **Database:** Prisma + SQLite (swap `provider` to `postgresql` for production)
- **Tracking:** Anonymous `gfs_visitor` cookie → `/api/track` → `LeadEvent` table

---

## Getting started

```bash
cd net-mortgage
npm install
cp .env.example .env      # or create .env manually (see below)
npx prisma migrate dev    # creates dev.db
npm run dev               # http://localhost:3000
```

### .env

```env
DATABASE_URL="file:./dev.db"
ADMIN_SECRET="change-me-in-production"
```

---

## Routes

| Route | Description |
|---|---|
| `/` | Landing page |
| `/calculator` | Two-column calculator (auto-calc, no submit button) |
| `/privacy` | Privacy policy (cookies, data sale disclosure) |
| `/terms` | Terms of use |
| `/api/track` | `POST` — log calculator event + metadata |
| `/api/leads` | `GET` — export lead events (requires `ADMIN_SECRET`) |
| `/admin/leads` | API reference page |

---

## Lead export

```bash
# All calculator_complete events since Jan 1 2025
curl "http://localhost:3000/api/leads?secret=YOUR_SECRET&eventType=calculator_complete&since=2025-01-01"
```

---

## Updating tax parameters

Edit `src/lib/federal-tax-parameters.ts`:

1. Add a new year block (copy `PARAMS_2025`, update values).
2. Register it in `TAX_PARAMS_REGISTRY`.
3. Bump `CURRENT_TAX_YEAR`.
4. Update the `asOfLabel` string with the IRS Rev. Proc. citation.

No other file needs to change — all calc functions call `getTaxParams(year)`.

---

## As of date policy

Every results panel shows the `asOfLabel` from the active tax-year block, e.g.:

> *Tax parameters as of January 2025 (IRS Rev. Proc. 2024-40; OBBBA §§ 70201, 70203)*

---

## Archived files

Original Flask app and Python modules are preserved in `../_archive/` for reference.

---

## Disclaimer

This tool is for informational purposes only and does not constitute tax or legal advice.
Always verify results with a qualified tax professional.
