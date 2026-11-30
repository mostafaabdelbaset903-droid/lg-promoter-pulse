# LG Promoter Pulse

Vite + React + Tailwind + Supabase. Four modules: 30-Sec Pulse, Daily Value Calculator, Smart Stock Waitlist (CSV matching), Area Manager Dashboard.

## Run
```bash
npm install
cp .env.example .env   # optional: leave empty for offline demo mode
npm run dev
```
## Supabase
1. Create a project, open SQL Editor, run `supabase/schema.sql`.
2. Put the project URL and anon key in `.env` (and in Vercel > Settings > Environment Variables).

## Privacy model
Tables have RLS enabled with no anon policies. The browser only calls `SECURITY DEFINER` functions (`p_*` for promoters, `m_*` for the manager). Each one re-checks the PIN and filters by `promoter_id`, so a promoter can never read another promoter's customers or sales.
PINs are 4 digits (low entropy). Before real rollout add attempt throttling and move to Supabase Auth.

## Stock CSV
`store_code,model_code,qty_available,expected_restock_date,batch_note` with store codes `LGBS, SDG, BT, CRF`.

## Deploy
Push to GitHub, import in Vercel (Vite preset), add the two env vars.

## Demo PINs
Promoters 1101, 1102, 2201-2204, 3301, 4401, 4402. Area Manager 2026.
