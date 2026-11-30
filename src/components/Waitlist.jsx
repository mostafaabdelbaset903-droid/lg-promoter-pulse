import { useState } from 'react'
import { api } from '../lib/api'
import { STATUS, fmt, ago, waLink } from './ui'

// Own customers only: rows come from p_waitlist(promoter_id, PIN).
export function Waitlist({ s, cat, rows, refresh, say }) {
  const [f, setF] = useState({ name: '', phone: '', model: '' }), [err, setErr] = useState(false)
  const ok = /^01[0125]\d{8}$/.test(f.phone)
  const save = async () => {
    if (!ok) return setErr(true)
    try { await api.add(s, { name: f.name || 'Walk-in customer', phone: f.phone, model: f.model || cat[0].model_code }); setF({ name: '', phone: '', model: f.model }); setErr(false); say('Customer added to waitlist'); refresh() } catch (e) { say(e.message) }
  }
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <input className="in" placeholder="Customer name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="in" style={err && !ok ? { boxShadow: '0 0 0 2px #FD312E' } : {}} placeholder="Phone 01xxxxxxxxx" inputMode="numeric" maxLength={11} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} />
        <select className="in col-span-2" value={f.model || cat[0]?.model_code} onChange={(e) => setF({ ...f, model: e.target.value })}>{cat.map((c) => <option key={c.model_code} value={c.model_code}>{c.display_name}</option>)}</select>
      </div>
      <button className="btn w-full" onClick={save}>Save to Waitlist</button>
      <div className="space-y-1.5 max-h-72 overflow-y-auto">
        {rows.map((w) => { const [bg, fg, pc] = STATUS[w.status]; return (
          <div key={w.id} className="rounded-xl p-3" style={{ background: 'var(--cv)' }}>
            <div className="flex items-center justify-between gap-2"><div className="min-w-0"><div className="text-[13px] font-semibold truncate">{w.name}</div><div className="text-[11px] truncate" style={{ color: 'var(--mu)' }}>{w.model_name} · {ago(w.created_at)}</div></div><span className="pill" style={{ background: bg, color: fg }}>{w.status}</span></div>
            <div className="h-1 rounded-full mt-2" style={{ background: 'var(--ln)' }}><div className="h-1 rounded-full" style={{ width: pc + '%', background: w.status === 'matched' ? '#FD312E' : 'var(--ink)' }} /></div>
          </div>) })}
        {!rows.length && <div className="text-center py-6 text-[13px]" style={{ color: 'var(--mu)' }}>No customers on your waitlist yet.</div>}
      </div>
    </div>
  )
}

// "Needs You": this promoter's own customers whose model just arrived.
export function Queue({ s, rows, refresh, say, setTab }) {
  const mat = rows.filter((w) => w.status === 'matched')
  const won = async (w) => { try { await api.status(s, w.id, 'sold'); say(`Closed won · EGP ${fmt(w.price)} recovered`); refresh() } catch (e) { say(e.message) } }
  return (
    <section className="card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3"><h2 className="text-[15px] font-bold flex items-center gap-2">Needs you <span className="pill text-white" style={{ background: '#FD312E' }}>{mat.length}</span></h2>
        <button className="text-[12px] font-semibold" style={{ color: 'var(--mu)' }} onClick={() => setTab('wait')}>Open waitlist →</button></div>
      <div className="space-y-2 max-h-[480px] overflow-y-auto">
        {mat.map((w) => (
          <div key={w.id} className="rounded-2xl p-3" style={{ background: 'var(--cv)' }}>
            <div className="flex justify-between text-[11px] font-semibold" style={{ color: 'var(--mu)' }}><span>● In stock</span><span>{ago(w.created_at)}</span></div>
            <div className="text-[14px] font-bold mt-1">{w.model_name} is in stock for {w.name}</div>
            <div className="text-[12px] mt-0.5" style={{ color: 'var(--mu)' }}>EGP {fmt(w.price)}</div>
            <div className="flex gap-2 mt-3">
              <a className="btn flex-1" href={waLink(w, s)} target="_blank" rel="noopener noreferrer" onClick={() => say('WhatsApp message ready')}>Call / WhatsApp</a>
              <button className="gh" style={{ background: 'var(--card)' }} onClick={() => won(w)}>Closed Won</button>
            </div>
          </div>))}
        {!mat.length && <div className="text-center py-10 text-[13px]" style={{ color: 'var(--mu)' }}>All caught up. No customers need a call.</div>}
      </div>
    </section>
  )
}
