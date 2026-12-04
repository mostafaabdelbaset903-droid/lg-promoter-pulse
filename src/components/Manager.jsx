import { useEffect, useState } from 'react'
import Papa from 'papaparse'
import { api } from '../lib/api'
import Hero from './Hero'
import { STATUS, fmt, ago } from './ui'

const SAMPLE = 'branch_code,model_code,quantity,expected_restock_date,batch_note\nSDG-ALM,F4V5VYP2T,3,,Week 49\nLGBS-ALM,55UT80006LA,2,,Week 49\nCRF-ALM,GN-B422SQCL,2,2026-12-07,\nXX,S75Q,1,,bad branch'
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0)

// Area Manager (PIN 2026): all branches/promoters, recovery rate, branch stock, PIN reset.
export default function Manager({ s, say }) {
  const [ov, setOv] = useState([]), [wl, setWl] = useState([]), [bs, setBs] = useState([]), [cat, setCat] = useState([])
  const [st, setSt] = useState(''), [pr, setPr] = useState(''), [show, setShow] = useState({}), [rs, setRs] = useState(null), [np, setNp] = useState(''), [res, setRes] = useState(null)
  const [u, setU] = useState({ b: '', m: '', q: '' })
  const load = () => { api.overview(s).then(setOv).catch((e) => say(e.message)); api.mwait(s).then(setWl); api.bstock(s).then(setBs) }
  useEffect(() => { load(); api.catalog().then(setCat) }, [])
  const branches = [...new Map(ov.map((o) => [o.branch_id, o.branch]))]
  const P = ov.filter((o) => (!st || o.branch_id === st) && (!pr || o.id === pr))
  const W = wl.filter((w) => P.some((o) => o.id === w.promoter_id)), B = bs.filter((x) => !st || x.branch_id === st)
  const sum = (k, a = P) => a.reduce((t, o) => t + o[k], 0), cv = sum('e') ? ((sum('d') / sum('e')) * 100).toFixed(1) : '0.0'
  const guard = async (fn) => { try { return await fn() } catch (e) { say(e.message) } }
  const doCsv = (rows) => guard(async () => { const r = await api.stock(s, rows); setRes(r); say(`${r.matched} customers alerted`); load() })
  const update = () => guard(async () => {
    const b = u.b || branches[0]?.[0], m = u.m || cat[0]?.model_code
    if (u.q === '' || !b) return say('Enter a quantity')
    const r = await api.setStock(s, b, m, +u.q); say(`Stock updated · ${r.matched} promoter alert(s) sent`); setU({ ...u, q: '' }); load()
  })
  const reset = (id) => guard(async () => { if (!/^\d{4}$/.test(np)) return say('PIN must be 4 digits'); await api.reset(s, id, np); say('PIN updated'); setRs(null); setNp(''); load() })
  const exp = () => { const t = Papa.unparse(W.map((w) => ({ branch: w.branch, promoter: w.promoter, customer: w.name, phone: w.phone, model: w.model, status: w.status, source: w.source }))); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = 'waitlist.csv'; a.click() }
  const matched = sum('matched')
  return (
    <div className="space-y-2 sm:space-y-3">
      <Hero label="Engagements today · selection" kpi={sum('e')} cv={cv} subs={[['Recovery rate', pct(sum('recovered'), sum('leads')) + '%'], ['Lost-sale leads', sum('leads')], ['10-day check-ins due', sum('fu_due')]]}
        vals={P.map((o) => o.e)} labels={P.map((o) => o.name.split(' ')[0])}
        banner={matched ? `${matched} in-stock customers are waiting for a promoter call.` : 'No pending stock matches. Update branch stock below.'} bannerBtn="Refresh" onBanner={load} />
      <section className="card p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <select className="in" value={st} onChange={(e) => { setSt(e.target.value); setPr('') }}><option value="">All branches</option>{branches.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
          <select className="in" value={pr} onChange={(e) => setPr(e.target.value)}><option value="">All promoters</option>{ov.filter((o) => !st || o.branch_id === st).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
        </div>
        <div className="lbl pt-1">Recovery rate by branch</div>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">{branches.map(([id, n]) => { const a = ov.filter((o) => o.branch_id === id), r = pct(sum('recovered', a), sum('leads', a)); return (
          <div key={id} className="rounded-xl p-3" style={{ background: 'var(--cv)' }}><div className="text-[11px] truncate" style={{ color: 'var(--mu)' }}>{n}</div>
            <div className="num text-2xl font-extrabold">{r}%</div><div className="text-[11px]" style={{ color: 'var(--mu)' }}>{sum('recovered', a)} of {sum('leads', a)} leads</div></div>) })}</div>
        <div className="lbl pt-1">Promoters · {P.length}</div>
        <div className="space-y-1.5">{P.map((o) => (
          <div key={o.id} className="rounded-xl p-3 text-[12px]" style={{ background: 'var(--cv)' }}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="min-w-0"><div className="text-[13px] font-bold truncate">{o.name}</div><div style={{ color: 'var(--mu)' }}>{o.branch} · recovery {pct(o.recovered, o.leads)}%</div></div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="num font-bold">{o.e} eng · {o.d} deals</span>
                <span className="pill" style={{ background: o.matched ? '#FEE2E2' : 'var(--card)', color: o.matched ? '#B91C1C' : 'var(--ink)' }}>{o.open_wait} open</span>
                {o.fu_due > 0 && <span className="pill" style={{ background: '#FD312E', color: '#fff' }}>{o.fu_due} check-in due</span>}
                <button className="gh !min-h-[40px] num" onClick={() => setShow({ ...show, [o.id]: !show[o.id] })}>{show[o.id] ? o.pin : '••••'}</button>
                <button className="gh !min-h-[40px]" onClick={() => { setRs(rs === o.id ? null : o.id); setNp('') }}>Reset PIN</button>
              </div>
            </div>
            {rs === o.id && <div className="flex gap-2 mt-2"><input className="in" inputMode="numeric" maxLength={4} placeholder="New 4-digit PIN" value={np} onChange={(e) => setNp(e.target.value.replace(/\D/g, ''))} /><button className="btn" onClick={() => reset(o.id)}>Save</button></div>}
          </div>))}</div>
        <div className="lbl pt-1">Branch stock · quick update</div>
        <div className="grid grid-cols-[1fr_1fr] sm:grid-cols-[1fr_1fr_90px_auto] gap-2">
          <select className="in" value={u.b || branches[0]?.[0] || ''} onChange={(e) => setU({ ...u, b: e.target.value })}>{branches.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
          <select className="in" value={u.m || cat[0]?.model_code || ''} onChange={(e) => setU({ ...u, m: e.target.value })}>{cat.map((c) => <option key={c.model_code} value={c.model_code}>{c.display_name}</option>)}</select>
          <input className="in" type="number" inputMode="numeric" min="0" placeholder="Qty" value={u.q} onChange={(e) => setU({ ...u, q: e.target.value })} />
          <button className="btn" onClick={update}>Update stock</button>
        </div>
        <div className="space-y-1">{B.map((x) => <div key={x.branch_id + x.model} className="flex justify-between gap-2 text-[12px] px-3 py-2 rounded-lg" style={{ background: 'var(--cv)' }}><span className="truncate">{x.branch} · {x.model_name}</span><b className="num" style={{ color: x.quantity ? 'inherit' : '#FD312E' }}>{x.quantity}</b></div>)}</div>
        <div className="lbl pt-1">Weekly stock CSV (branch_code, model_code, quantity)</div>
        <div className="flex flex-wrap gap-2">
          <label className="btn cursor-pointer">Upload CSV<input type="file" accept=".csv" className="hidden" onChange={(e) => { const f = e.target.files[0]; if (f) Papa.parse(f, { header: true, skipEmptyLines: true, complete: (r) => doCsv(r.data) }) }} /></label>
          <button className="gh" onClick={() => doCsv(Papa.parse(SAMPLE, { header: true, skipEmptyLines: true }).data)}>Load sample</button>
          <button className="gh" onClick={exp}>Export CSV</button>
        </div>
        {res && <div className="rounded-xl p-3 text-[12px]" style={{ background: 'var(--cv)' }}><b>{res.matched}</b> customers alerted · {res.rows} rows read{res.bad?.length ? <span style={{ color: '#FD312E' }}> · unmatched: {res.bad.join(', ')}</span> : null}</div>}
        <div className="lbl pt-1">Customers · {W.length}</div>
        <div className="space-y-1.5 max-h-80 overflow-y-auto">{W.map((w) => { const [bg, fg] = STATUS[w.status]; return (
          <div key={w.id} className="rounded-xl p-3 flex items-center justify-between gap-2 text-[12px]" style={{ background: 'var(--cv)' }}>
            <div className="min-w-0"><div className="text-[13px] font-semibold truncate">{w.name} · {w.model_name}</div><div className="truncate" style={{ color: 'var(--mu)' }}>{w.branch} · {w.promoter} · EGP {fmt(w.price)} · {ago(w.created_at)}</div></div>
            <span className="pill" style={{ background: bg, color: fg }}>{w.status.replace('_', ' ')}</span></div>) })}</div>
      </section>
    </div>
  )
}
