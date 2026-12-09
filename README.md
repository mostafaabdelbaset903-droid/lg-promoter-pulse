# LG Promoter Pulse

Vite + React + Tailwind + Supabase. Four modules: 30-Sec Pulse, Daily Value Calculator, Smart Stock Waitlist (CSV matching), Area Manager Dashboard.

## Run
```bash
npm install
cp .env.example .env   # optional: leave empty for offline demo mode
npm run dev
```
## Supabase
1. New project: run `supabase/schema.sql`. Existing v2 database: run `supabase/migration.sql` (idempotent, safe to re-run).
2. Put the project URL and anon key in `.env` (and in Vercel > Settings > Environment Variables).

## Privacy model
Tables have RLS enabled with no anon policies. The browser only calls `SECURITY DEFINER` functions (`p_*` for promoters, `m_*` for the manager). Each one re-checks the PIN and filters by `promoter_id`, so a promoter can never read another promoter's customers or sales.
PINs are 4 digits (low entropy). Before real rollout add attempt throttling and move to Supabase Auth.

## Theme and language (frontend only, no schema changes)
- ☀️/🌙 theme switch (default **light**) and عربي/EN switch sit in the header and on the sign-in card; both are saved in `localStorage` (`lgpp-theme`, `lgpp-lang`).
- Arabic sets `lang="ar"` + `dir="rtl"` and uses the Cairo font. Model codes, phone numbers, CSV headers and branch names are kept `dir="ltr"`.
- Translations live in `src/lib/ar.js` (key = English string). Add a new UI string with `t('English text')` and an entry in `ar.js`.

## Real catalog (210 models)
`supabase/catalog.csv` (column `Model_Code`) is loaded into `product_catalog` by `schema.sql` / `migration.sql`; the old 8 demo models and their demo leads/stock are removed. Model pickers are type-ahead (`OLED`, `83`, `GC-`).

## Stock CSV
Two accepted formats (headers are case/punctuation-insensitive, BOM safe):
- `BRANCH_CODE,MODEL_CODE,QUANTITY` (branch codes `LGBS-ALM, SDG-ALM, BT-ALM, CRF-ALM`)
- `Model_Code,Qty` : every row applies to the branch picked in the Manager dashboard dropdown.
Model codes are normalized (trim, NBSP/zero-width removal, uppercase, punctuation-insensitive), so `GC.X22FFQAB` maps to `GC-X22FFQAB`. `quantity` is the absolute stock for that branch + model; quantity > 0 alerts that branch's waiting customers for that exact model. Add a branch: `insert into branches (branch_code,name,chain) values (...)`.

## Follow-up
Closed Won (or a Walk-in Closed Sale) saves `closed_at` and `followup_due_at = +10 days`; after that a 10-Day Customer Check-In card appears with Call, WhatsApp and Mark Done.

## Deploy
Push to GitHub, import in Vercel (Vite preset), add the two env vars.

## Demo PINs
Promoters 1101, 1102, 2201-2204, 3301, 4401, 4402. Area Manager 2026.
