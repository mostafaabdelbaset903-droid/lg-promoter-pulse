// Offline demo backend. Mirrors the Supabase RPCs, including PIN checks and per-promoter isolation.
const stores = [['s1','LGBS','LG Brand Shop'],['s2','SDG','Sharaf DG'],['s3','BT','B.TECH'],['s4','CRF','Carrefour']].map(([id,store_code,name]) => ({ id, store_code, name }))
const promoters = [['p1','s1','Mohamed Amin','1101'],['p2','s1','Walid Alaa','1102'],['p3','s2','Mohamed Yehia','2201'],['p4','s2','Ezzat','2202'],['p5','s2','Amgad','2203'],['p6','s2','Walid El-Mawardy','2204'],['p7','s3','Haitham Samy','3301'],['p8','s4','Ahmed Morsy','4401'],['p9','s4','Shika','4402']].map(([id,store_id,full_name,pin]) => ({ id, store_id, full_name, pin }))
const CATALOG = [['OLED65C46LA','LG OLED evo C4 65"',98000],['75QNED86T6A','LG QNED86 75"',62000],['55UT80006LA','LG UHD 55"',24500],['43UT80006LA','LG UHD 43"',16500],['GN-B422SQCL','LG Top-Mount Fridge 423 L',38000],['F4V5VYP2T','LG AI DD Washer 9 kg',31500],['S4-Q18KL3QA','LG Dual Inverter AC 1.5 HP',27500],['S75Q','LG Soundbar S75Q',14500]].map(([model_code,display_name,price_egp]) => ({ model_code, display_name, price_egp }))
const shifts = {}; promoters.forEach((p, i) => { shifts[p.id] = { e: 18 + i * 4, d: 5 + (i % 4) * 2, u: 2 + (i % 3), pl: 1 + (i % 2) } })
const now = Date.now()
const wl = [['p1','Tarek Mahmoud','01001112233','OLED65C46LA','matched',12],['p1','Dina Farouk','01113334455','55UT80006LA','waiting',180],['p3','Aya Mansour','01113332211','75QNED86T6A','matched',34],['p4','Hossam Gamal','01225556677','F4V5VYP2T','waiting',260],['p5','Rania Sherif','01007778899','S4-Q18KL3QA','notified',420],['p7','Mahmoud Nabil','01550001122','75QNED86T6A','matched',61],['p8','Karim Adel','01229998877','GN-B422SQCL','waiting',600],['p9','Mona Zaki','01008889900','S75Q','waiting',900]].map(([pid,name,phone,model,status,m], i) => ({ id: 'w' + i, pid, name, phone, model, status, t: now - m * 60000 }))
const P = (id) => promoters.find((p) => p.id === id)
const auth = (s) => { if (!promoters.some((p) => p.id === s.id && p.pin === s.pin)) throw new Error('unauthorized') }
const mauth = (s) => { if (s.pin !== '2026') throw new Error('unauthorized') }
const cat = (m) => CATALOG.find((c) => c.model_code === m)
const shape = (w) => ({ id: w.id, name: w.name, phone: w.phone, model: w.model, model_name: cat(w.model).display_name, price: cat(w.model).price_egp, status: w.status, created_at: new Date(w.t).toISOString() })
export const api = {
  stores: async () => stores,
  promoters: async (s) => promoters.filter((p) => p.store_id === s).map(({ id, full_name }) => ({ id, full_name })),
  catalog: async () => CATALOG,
  loginP: async (id, pin) => promoters.some((p) => p.id === id && p.pin === pin),
  loginM: async (pin) => pin === '2026',
  today: async (s) => { auth(s); const x = shifts[s.id]; return { shoppers_engaged: x.e, closed_deals: x.d, step_ups: x.u, plus_ones: x.pl } },
  submit: async (s, v) => { auth(s); const x = shifts[s.id]; x.e += v.e; x.d += v.d; x.u += v.u; x.pl += v.p },
  wait: async (s) => { auth(s); return wl.filter((w) => w.pid === s.id).map(shape).reverse() },
  add: async (s, f) => { auth(s); wl.push({ id: 'w' + Date.now(), pid: s.id, name: f.name, phone: f.phone, model: f.model, status: 'waiting', t: Date.now() }) },
  status: async (s, id, st) => { auth(s); wl.forEach((w) => { if (w.id === id && w.pid === s.id) w.status = st }) },
  overview: async (s) => { mauth(s); return promoters.map((p) => { const x = shifts[p.id], mine = wl.filter((w) => w.pid === p.id); return { id: p.id, name: p.full_name, store: stores.find((t) => t.id === p.store_id).name, store_id: p.store_id, pin: p.pin, e: x.e, d: x.d, u: x.u, pl: x.pl, open_wait: mine.filter((w) => ['waiting','matched'].includes(w.status)).length, matched: mine.filter((w) => w.status === 'matched').length } }) },
  mwait: async (s) => { mauth(s); return wl.map((w) => ({ ...shape(w), promoter_id: w.pid, promoter: P(w.pid).full_name })) },
  reset: async (s, id, np) => { mauth(s); P(id).pin = np },
  stock: async (s, rows) => {
    mauth(s); let matched = 0; const bad = []
    rows.forEach((r) => {
      const st = stores.find((x) => x.store_code === (r.store_code || '').trim().toUpperCase()), mo = (r.model_code || '').trim().toUpperCase()
      if (!st || !cat(mo)) return bad.push(r.store_code || '?')
      wl.filter((w) => P(w.pid).store_id === st.id && w.model === mo && w.status === 'waiting').sort((a, b) => a.t - b.t).slice(0, parseInt(r.qty_available) || 0).forEach((w) => { w.status = 'matched'; matched++ })
    })
    return { matched, bad, rows: rows.length }
  },
}
