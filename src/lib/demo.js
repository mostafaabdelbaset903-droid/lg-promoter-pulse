// Offline demo backend. Mirrors the Supabase RPCs: PIN checks, promoter+branch isolation,
// branch_stock auto-match, closed_won + 10-day follow-up.
const branches = [['b1','LGBS-ALM','LG Brand Shop Almaza'],['b2','SDG-ALM','Sharaf DG Almaza'],['b3','BT-ALM','B.TECH Almaza'],['b4','CRF-ALM','Carrefour Almaza']].map(([id,branch_code,name]) => ({ id, branch_code, name }))
const promoters = [['p1','b1','Mohamed Amin','1101'],['p2','b1','Walid Alaa','1102'],['p3','b2','Mohamed Yehia','2201'],['p4','b2','Ezzat','2202'],['p5','b2','Amgad','2203'],['p6','b2','Walid El-Mawardy','2204'],['p7','b3','Haitham Samy','3301'],['p8','b4','Ahmed Morsy','4401'],['p9','b4','Shika','4402']].map(([id,branch_id,full_name,pin]) => ({ id, branch_id, full_name, pin }))
const CAT = [['OLED65C46LA','LG OLED evo C4 65"',98000],['75QNED86T6A','LG QNED86 75"',62000],['55UT80006LA','LG UHD 55"',24500],['43UT80006LA','LG UHD 43"',16500],['GN-B422SQCL','LG Top-Mount Fridge 423 L',38000],['F4V5VYP2T','LG AI DD Washer 9 kg',31500],['S4-Q18KL3QA','LG Dual Inverter AC 1.5 HP',27500],['S75Q','LG Soundbar S75Q',14500]].map(([model_code,display_name,price_egp]) => ({ model_code, display_name, price_egp }))
const shifts = {}; promoters.forEach((p, i) => { shifts[p.id] = { e: 18 + i * 4, d: 5 + (i % 4) * 2, u: 2 + (i % 3), pl: 1 + (i % 2) } })
const H = 3600000, D = 86400000, now = () => Date.now()
let n = 0
const mk = (pid, name, phone, model, status, source, hrs, closedDays) => ({ id: 'w' + n++, pid, bid: P(pid).branch_id, name, phone, model, status, source, t: now() - hrs * H, ct: closedDays != null ? now() - closedDays * D : null, fd: false })
const P = (id) => promoters.find((p) => p.id === id), cat = (m) => CAT.find((c) => c.model_code === m)
const wl = [mk('p1','Tarek Mahmoud','01001112233','OLED65C46LA','matched','waitlist',3), mk('p1','Dina Farouk','01113334455','55UT80006LA','waiting','waitlist',48), mk('p2','Hany Selim','01009990011','S75Q','closed_won','walkin',300,11),
  mk('p3','Aya Mansour','01113332211','75QNED86T6A','matched','waitlist',6), mk('p4','Hossam Gamal','01225556677','F4V5VYP2T','waiting','waitlist',70), mk('p5','Rania Sherif','01007778899','S4-Q18KL3QA','closed_won','waitlist',200,12),
  mk('p6','Sara Ali','01114445566','43UT80006LA','closed_won','walkin',100,3), mk('p7','Mahmoud Nabil','01550001122','75QNED86T6A','matched','waitlist',10), mk('p8','Karim Adel','01229998877','GN-B422SQCL','waiting','waitlist',90), mk('p9','Mona Zaki','01008889900','S75Q','closed_won','waitlist',120,5)]
const stock = [['b1','OLED65C46LA',2],['b1','55UT80006LA',0],['b2','75QNED86T6A',1],['b2','F4V5VYP2T',0],['b3','75QNED86T6A',1],['b4','GN-B422SQCL',0],['b4','S75Q',4]].map(([b, m, q]) => ({ b, m, q }))
const auth = (s) => { if (!promoters.some((p) => p.id === s.id && p.pin === s.pin)) throw new Error('unauthorized') }
const mauth = (s) => { if (s.pin !== '2026') throw new Error('unauthorized') }
const shape = (w) => ({ id: w.id, name: w.name, phone: w.phone, model: w.model, model_name: cat(w.model).display_name, price: cat(w.model).price_egp, status: w.status, source: w.source, created_at: new Date(w.t).toISOString(), closed_at: w.ct && new Date(w.ct).toISOString(), followup_due_at: w.ct && new Date(w.ct + 10 * D).toISOString(), followup_done: w.fd })
// auto-match: waiting leads of THAT branch + model, oldest first, never beyond free stock
const match = (b, m) => {
  const q = (stock.find((x) => x.b === b && x.m === m) || { q: 0 }).q, held = wl.filter((w) => w.bid === b && w.model === m && w.status === 'matched').length
  const hit = wl.filter((w) => w.bid === b && w.model === m && w.status === 'waiting').sort((a, c) => a.t - c.t).slice(0, Math.max(q - held, 0)); hit.forEach((w) => { w.status = 'matched' }); return hit.length
}
const setQ = (b, m, q) => { const r = stock.find((x) => x.b === b && x.m === m); r ? (r.q = q) : stock.push({ b, m, q }); return match(b, m) }
const dec = (b, m) => { const r = stock.find((x) => x.b === b && x.m === m); if (r) r.q = Math.max(r.q - 1, 0) }
const mine = (s) => wl.filter((w) => w.pid === s.id && w.bid === P(s.id).branch_id)
export const api = {
  branches: async () => branches,
  promoters: async (b) => promoters.filter((p) => p.branch_id === b).map(({ id, full_name }) => ({ id, full_name })),
  catalog: async () => CAT,
  loginP: async (id, pin) => promoters.some((p) => p.id === id && p.pin === pin),
  loginM: async (pin) => pin === '2026',
  today: async (s) => { auth(s); const x = shifts[s.id]; return { shoppers_engaged: x.e, closed_deals: x.d, step_ups: x.u, plus_ones: x.pl } },
  submit: async (s, v) => { auth(s); const x = shifts[s.id]; x.e += v.e; x.d += v.d; x.u += v.u; x.pl += v.p },
  wait: async (s) => { auth(s); return mine(s).map(shape).reverse() },
  add: async (s, f) => { auth(s); const w = mk(s.id, f.name, f.phone, f.model, 'waiting', 'waitlist', 0); wl.push(w); match(w.bid, f.model) },
  walkin: async (s, f) => { auth(s); const w = mk(s.id, f.name, f.phone, f.model, 'closed_won', 'walkin', 0, 0); wl.push(w); dec(w.bid, f.model) },
  close: async (s, id) => { auth(s); const w = mine(s).find((x) => x.id === id); if (!w || !['waiting', 'matched', 'notified'].includes(w.status)) throw new Error('lead not open'); if (w.status === 'matched') dec(w.bid, w.model); w.status = 'closed_won'; w.ct = now(); w.fd = false },
  done: async (s, id) => { auth(s); mine(s).forEach((w) => { if (w.id === id && w.status === 'closed_won') w.fd = true }) },
  overview: async (s) => { mauth(s); return promoters.map((p) => { const x = shifts[p.id], m = wl.filter((w) => w.pid === p.id); return { id: p.id, name: p.full_name, branch: branches.find((b) => b.id === p.branch_id).name, branch_id: p.branch_id, pin: p.pin, e: x.e, d: x.d, u: x.u, pl: x.pl,
    open_wait: m.filter((w) => ['waiting', 'matched', 'notified'].includes(w.status)).length, matched: m.filter((w) => w.status === 'matched').length, leads: m.filter((w) => w.source === 'waitlist').length,
    recovered: m.filter((w) => w.source === 'waitlist' && w.status === 'closed_won').length, walkins: m.filter((w) => w.source === 'walkin').length, fu_due: m.filter((w) => w.status === 'closed_won' && !w.fd && w.ct + 10 * D <= now()).length } }) },
  mwait: async (s) => { mauth(s); return wl.map((w) => ({ ...shape(w), promoter_id: w.pid, promoter: P(w.pid).full_name, branch_id: w.bid, branch: branches.find((b) => b.id === w.bid).name })) },
  bstock: async (s) => { mauth(s); return stock.map((x) => ({ branch_id: x.b, branch: branches.find((b) => b.id === x.b).name, model: x.m, model_name: cat(x.m).display_name, quantity: x.q })) },
  setStock: async (s, b, m, q) => { mauth(s); if (q < 0) throw new Error('quantity must be 0 or more'); return { matched: setQ(b, m, q) } },
  stock: async (s, rows) => {
    mauth(s); let matched = 0; const bad = []
    rows.forEach((r) => {
      const b = branches.find((x) => x.branch_code === (r.branch_code || '').trim().toUpperCase() || x.id === (r.branch_id || '').trim()), m = (r.model_code || '').trim().toUpperCase(), raw = String(r.quantity ?? r.qty_available ?? '').trim()
      if (!b || !cat(m) || !/^\d+$/.test(raw)) return bad.push(r.branch_code || r.branch_id || '?')
      matched += setQ(b.id, m, +raw)
    })
    return { matched, bad, rows: rows.length }
  },
  reset: async (s, id, np) => { mauth(s); P(id).pin = np },
}
