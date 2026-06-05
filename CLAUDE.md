# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Start dev server
npm run build      # prisma generate + next build
npm run lint       # ESLint
```

No test suite exists yet.

## Architecture

**Next.js 16 App Router / TypeScript / Tailwind CSS v4 / Prisma + SQLite**

A financial calculator app computing true net monthly housing costs after federal and state tax savings. Three calculator variants (first home, current homeowner, second home) all share a single reusable `CalculatorClient.tsx` component — each route is a thin wrapper.

### Calculation pipeline

```
User input (TaxInputs + LoanInputs)
  → canCalculate() guard
  → runCalculations() in src/lib/calculations.ts   ← pure TS, no side effects
  → CalculationResults displayed in right panel
```

Results update on every keystroke via `useEffect([tax, loan])` — there is no submit button.

### Tax parameter system

`src/lib/federal-tax-parameters.ts` is the single source of truth for federal brackets, SALT cap (OBBBA 2025 phase-down logic), AMT, PMI deductibility, and mortgage interest limits. It exports a `TAX_PARAMS_REGISTRY` keyed by year and a `getTaxParams(year)` helper. State tax data lives in `src/lib/state-tax-parameters.ts`. Touch these files when tax law changes; do not hard-code numbers elsewhere.

### Key file map

| Path | Purpose |
|---|---|
| `src/lib/federal-tax-parameters.ts` | All federal tax constants (2025–2026) |
| `src/lib/state-tax-parameters.ts` | 50-state tax brackets |
| `src/lib/calculations.ts` | Core calculation logic |
| `src/types/index.ts` | `FilingStatus`, `TaxInputs`, `LoanInputs`, `CalculationResults` |
| `src/app/calculator/CalculatorClient.tsx` | Shared calculator UI (829 lines) |
| `src/components/CurrencyInput.tsx` | `$`-prefixed formatted input |
| `src/components/TooltipLabel.tsx` | Label + hover tooltip |
| `src/app/globals.css` | CSS design tokens (all colors, typography) |

### Design system

Dark editorial theme. All colors come from CSS variables defined in `globals.css` — never use raw hex values in component files.

- `--bg: #0c0e14`, `--accent: #c8a84b` (gold), `--text-primary: #ede9df`
- Fonts: Cormorant Garamond (display) + DM Sans (body)
- Icon rule: custom inline SVGs only — no emojis anywhere

Utility classes: `.btn-primary`, `.btn-ghost`, `.dark-input`, `.dark-select`, `.calc-card`, `.nav-link`.

### Tracking & database

Visitor tracking is **disabled** pending LLC formation. The Prisma `LeadEvent` schema and `/api/track` route exist but are commented out. To re-enable: uncomment the Prisma import in `src/app/api/track/route.ts` and the `fetch` call in `CalculatorClient.tsx`.

### Environment variables

```
DATABASE_URL        SQLite path (production: PostgreSQL)
ADMIN_SECRET        Token for GET /api/leads
RESEND_API_KEY      Resend email service
CONTACT_EMAIL       Contact form destination address(es)
```
