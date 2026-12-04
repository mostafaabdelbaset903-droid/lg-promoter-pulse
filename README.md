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

## Stock CSV
`branch_code,model_code,quantity,expected_restock_date,batch_note` (a `branch_id` UUID column also works). Branch codes: `LGBS-ALM, SDG-ALM, BT-ALM, CRF-ALM`. `quantity` is the absolute stock for that branch + model; quantity > 0 alerts that branch's waiting customers. Add a branch: `insert into branches (branch_code,name,chain) values (...)`.

## Follow-up
Closed Won (or a Walk-in Closed Sale) saves `closed_at` and `followup_due_at = +10 days`; after that a 10-Day Customer Check-In card appears with Call, WhatsApp and Mark Done.

## Deploy
Push to GitHub, import in Vercel (Vite preset), add the two env vars.

## Demo PINs
Promoters 1101, 1102, 2201-2204, 3301, 4401, 4402. Area Manager 2026.
