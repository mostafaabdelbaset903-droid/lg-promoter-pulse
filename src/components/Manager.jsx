import { useEffect, useState } from 'react'
import Papa from 'papaparse'
import { api } from '../lib/api'
import Hero from './Hero'
import { STATUS, fmt, ago } from './ui'

const SAMPLE = 'store_code,model_code,qty_available,expected_restock_date,batch_note\nBT,75QNED86T6A,2,,Week 49\nSDG,F4V5VYP2T,3,,Week 49\nCRF,GN-B422SQCL,2,2026-12-07,\nXX,S75Q,1,,bad store'

// Area Manager (PIN 2026): all 9 promoters, filters, PIN view/reset, CSV stock matching.
export default function Manager({ s, say }) {
  const [ov, setOv] = useState([]), [wl, setWl] = useState([]), [st, setSt] = useState(''), [pr, setPr] = useState('')
  const [show, setShow] = useState({}), [rs, setRs] = useState(null), [np, setNp] = useState(''), [res, setRes] = useState(null)
  const load = () => { api.overview(s).then(setOv).catch((e) => say(e.message)); api.mwait(s).then(setWl) }
  useEffect(load, [])
  const stores = [...new Map(ov.map((o) => [o.store_id, o.store]))]
  const P = ov.filter((o) => (!st || o.store_id === st) && (!pr || o.id === pr)), W = wl.filter((w) => P.some((o) => o.id === w.promoter_id))
  const sum = (k) => P.reduce((a, o) => a + o[k], 0), cv = sum('e') ? ((sum('d') / sum('e')) * 100).toFixed(1) : '0.0'
  const doCsv = async (rows) => { try { const r = await api.stock(s, rows); setRes(r); say(`${r.matched} customers matched to new stock`); load() } catch (e) { say(e.message) } }
  const reset = async (id) => { if (!/^\d{4}$/.test(np)) return say('PIN must be 4 digits'); try { await api.reset(s, id, np); say('PIN updated'); setRs(null); setNp(''); load() } catch (e) { say(e.message) } }
  const exp = () => { const t = Papa.unparse(W.map((w) => ({ promoter: w.promoter, customer: w.name, phone: w.phone, model: w.model, status: w.status }))); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = 'waitlist.csv'; a.click() }
  const matched = sum('matched')
  return (
    <div className="space-y-2 sm:space-y-3">
      <Hero label="Engagements today · selection" kpi={sum('e')} cv={cv} subs={[['Closed deals', sum('d')], ['Step-ups', sum('u')], ['Plus-ones', sum('pl')]]}
        vals={P.map((o) => o.e)} labels={P.map((o) => o.name.split(' ')[0])}
        banner={matched ? `${matched} matched customers are waiting for a promoter call.` : 'No pending stock matches. Upload this week’s stock CSV.'} bannerBtn="Refresh" onBanner={load} />
      <section className="card p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <select className="in" value={st} onChange={(e) => { setSt(e.target.value); setPr('') }}><option value="">All stores</option>{stores.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
          <select className="in" value={pr} onChange={(e) => setPr(e.target.value)}><option value="">All promoters</option>{ov.filter((o) => !st || o.store_id === st).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
        </div>
        <div className="lbl pt-1">Promoters · {P.length}</div>
        <div className="space-y-1.5">{P.map((o) => (
          <div key={o.id} className="rounded-xl p-3 text-[12px]" style={{ background: 'var(--cv)' }}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="min-w-0"><div className="text-[13px] font-bold truncate">{o.name}</div><div style={{ color: 'var(--mu)' }}>{o.store}</div></div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="num font-bold">{o.e} eng · {o.d} deals</span>
                <span className="pill" style={{ background: o.matched ? '#FEE2E2' : 'var(--card)', color: o.matched ? '#B91C1C' : 'var(--ink)' }}>{o.open_wait} open</span>
                <button className="gh !min-h-[40px] num" onClick={() => setShow({ ...show, [o.id]: !show[o.id] })}>{show[o.id] ? o.pin : '••••'}</button>
                <button className="gh !min-h-[40px]" onClick={() => { setRs(rs === o.id ? null : o.id); setNp('') }}>Reset PIN</button>
              </div>
            </div>
            {rs === o.id && <div className="flex gap-2 mt-2"><input className="in" inputMode="numeric" maxLength={4} placeholder="New 4-digit PIN" value={np} onChange={(e) => setNp(e.target.value.replace(/\D/g, ''))} /><button className="btn" onClick={() => reset(o.id)}>Save</button></div>}
          </div>))}</div>
        <div className="lbl pt-1">Weekly stock CSV</div>
        <div className="flex flex-wrap gap-2">
          <label className="btn cursor-pointer">Upload CSV<input type="file" accept=".csv" className="hidden" onChange={(e) => { const f = e.target.files[0]; if (f) Papa.parse(f, { header: true, skipEmptyLines: true, complete: (r) => doCsv(r.data) }) }} /></label>
          <button className="gh" onClick={() => doCsv(Papa.parse(SAMPLE, { header: true, skipEmptyLines: true }).data)}>Load sample</button>
          <button className="gh" onClick={exp}>Export CSV</button>
        </div>
        {res && <div className="rounded-xl p-3 text-[12px]" style={{ background: 'var(--cv)' }}><b>{res.matched}</b> customers matched · {res.rows} rows read{res.bad?.length ? <span style={{ color: '#FD312E' }}> · unmatched: {res.bad.join(', ')}</span> : null}</div>}
        <div className="lbl pt-1">Customers · {W.length}</div>
        <div className="space-y-1.5 max-h-80 overflow-y-auto">{W.map((w) => { const [bg, fg] = STATUS[w.status]; return (
          <div key={w.id} className="rounded-xl p-3 flex items-center justify-between gap-2 text-[12px]" style={{ background: 'var(--cv)' }}>
            <div className="min-w-0"><div className="text-[13px] font-semibold truncate">{w.name} · {w.model_name}</div><div className="truncate" style={{ color: 'var(--mu)' }}>{w.promoter} · EGP {fmt(w.price)} · {ago(w.created_at)}</div></div>
            <span className="pill" style={{ background: bg, color: fg }}>{w.status}</span></div>) })}</div>
      </section>
    </div>
  )
}
