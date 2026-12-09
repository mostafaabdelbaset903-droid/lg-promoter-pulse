import { useState } from 'react'
import { api } from '../lib/api'
import ModelSelect from './ModelSelect'
import { STATUS, ago, isDue, tel, waStock, waFollow, egp, stLabel } from './ui'
import { useI18n } from '../lib/i18n'

// Own customers only: rows come from p_waitlist(promoter_id, PIN) and are scoped to the promoter's branch.
export function Waitlist({ s, cat, rows, refresh, say }) {
  const { t, ar } = useI18n()
  const [mode, setMode] = useState('lead'), [f, setF] = useState({ name: '', phone: '', model: '' }), [err, setErr] = useState(false)
  const ok = /^01[0125]\d{8}$/.test(f.phone)
  const save = async () => {
    if (!ok || !f.model) return setErr(true)
    const a = { name: f.name || (mode === 'lead' ? t('Walk-in customer') : t('Customer')), phone: f.phone, model: f.model }
    try {
      if (mode === 'lead') { await api.add(s, a); say('Customer added to waitlist') } else { await api.walkin(s, a); say('Closed sale logged · 10-day check-in scheduled') }
      setF({ name: '', phone: '', model: '' }); setErr(false); refresh()
    } catch (e) { say(e.message) }
  }
  return (
    <div className="space-y-3">
      <div className="flex p-1 rounded-full" style={{ background: 'var(--cv)' }}>{[['lead', 'Waiting customer'], ['sale', 'Walk-in closed sale']].map(([k, label]) => (
        <button key={k} onClick={() => setMode(k)} className="flex-1 min-h-[44px] rounded-full text-[12px] font-semibold" style={{ background: mode === k ? 'var(--btn)' : 'transparent', color: mode === k ? 'var(--bi)' : 'var(--mu)' }}>{t(label)}</button>))}</div>
      <div className="grid grid-cols-2 gap-2">
        <input className="in" placeholder={t('Customer name')} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="in" style={err && !ok ? { boxShadow: '0 0 0 2px var(--red)' } : {}} placeholder="01xxxxxxxxx" aria-label={t('Customer phone')} dir="ltr" inputMode="numeric" maxLength={11} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} />
        <div className="col-span-2"><ModelSelect cat={cat} value={f.model} onChange={(m) => setF({ ...f, model: m })} /></div>
      </div>
      {err && !f.model && <div className="text-[12px]" style={{ color: 'var(--red)' }}>{t('Pick a model first.')}</div>}
      <button className="btn w-full" onClick={save}>{mode === 'lead' ? t('Save to Waitlist') : t('Log Closed Sale')}</button>
      <div className="space-y-1.5 max-h-72 overflow-y-auto">
        {rows.map((w) => { const [bg, fg, pc] = STATUS[w.status]; return (
          <div key={w.id} className="rounded-xl p-3" style={{ background: 'var(--cv)' }}>
            <div className="flex items-center justify-between gap-2"><div className="min-w-0"><div className="text-[13px] font-semibold truncate">{w.name}{w.source === 'walkin' && ' · ' + t('walk-in')}</div><div className="text-[11px] truncate" style={{ color: 'var(--mu)' }}><bdi dir="ltr">{w.model_name}</bdi> · {ago(w.created_at, ar)}</div></div><span className="pill" style={{ background: bg, color: fg }}>{stLabel(t, w.status)}</span></div>
            <div className="h-1 rounded-full mt-2" style={{ background: 'var(--ln)' }}><div className="h-1 rounded-full" style={{ width: pc + '%', background: w.status === 'matched' ? 'var(--red)' : 'var(--ink)' }} /></div>
          </div>) })}
        {!rows.length && <div className="text-center py-6 text-[13px]" style={{ color: 'var(--mu)' }}>{t('No customers yet.')}</div>}
      </div>
    </div>
  )
}

// "Needs You": this promoter's own customers whose model is now in stock at THEIR branch.
export function Queue({ s, rows, refresh, say, setTab }) {
  const { t, ar } = useI18n()
  const mat = rows.filter((w) => w.status === 'matched')
  const won = async (w) => { try { await api.close(s, w.id); say(`${t('Closed won')}${egp(w.price)} · ${t('10-day check-in scheduled')}`); refresh() } catch (e) { say(e.message) } }
  return (
    <section className="card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3"><h2 className="text-[15px] font-bold flex items-center gap-2">{t('Needs you')} <span className="pill text-white" style={{ background: 'var(--red)' }}>{mat.length}</span></h2>
        <button className="text-[12px] font-semibold" style={{ color: 'var(--mu)' }} onClick={() => setTab('wait')}>{t('Open waitlist →')}</button></div>
      <div className="space-y-2 max-h-[480px] overflow-y-auto">
        {mat.map((w) => (
          <div key={w.id} className="rounded-2xl p-3" style={{ background: 'var(--cv)' }}>
            <div className="flex justify-between text-[11px] font-semibold" style={{ color: '#B91C1C' }}><span>{t('● IN STOCK')}</span><span style={{ color: 'var(--mu)' }}>{ago(w.created_at, ar)}</span></div>
            <div className="text-[14px] font-bold mt-1">{t('{model} is in stock for {name}', { model: <bdi dir="ltr">{w.model_name}</bdi>, name: w.name })}</div>
            <div className="text-[12px] mt-0.5" style={{ color: 'var(--mu)' }}><bdi dir="ltr">{w.phone}</bdi>{egp(w.price)}</div>
            <div className="flex gap-2 mt-3 flex-wrap">
              <a className="gh" href={tel(w)}>{t('Call')}</a>
              <a className="btn flex-1" href={waStock(w, s)} target="_blank" rel="noopener noreferrer">{t('WhatsApp')}</a>
              <button className="gh" style={{ background: 'var(--card)' }} onClick={() => won(w)}>{t('Closed Won')}</button>
            </div>
          </div>))}
        {!mat.length && <div className="text-center py-10 text-[13px]" style={{ color: 'var(--mu)' }}>{t('All caught up. No customers need a call.')}</div>}
      </div>
    </section>
  )
}

// 10-Day Customer Check-In: closed_won deals whose followup_due_at has passed and are not done.
export function FollowUps({ s, rows, refresh, say }) {
  const { t, ar } = useI18n()
  const due = rows.filter(isDue)
  if (!due.length) return null
  const done = async (w) => { try { await api.done(s, w.id); say('Check-in marked done'); refresh() } catch (e) { say(e.message) } }
  return (
    <section className="card p-4 sm:p-5" style={{ boxShadow: '0 0 0 2px var(--red), 0 12px 28px -14px rgba(253,49,46,.45)' }}>
      <h2 className="text-[15px] font-bold flex items-center gap-2 mb-3">{t('10-Day Customer Check-In')} <span className="pill text-white" style={{ background: 'var(--red)' }}>{due.length}</span></h2>
      <div className="grid md:grid-cols-2 gap-2">{due.map((w) => (
        <div key={w.id} className="rounded-2xl p-3" style={{ background: 'var(--cv)' }}>
          <div className="text-[14px] font-bold">{w.name} · <bdi dir="ltr">{w.model_name}</bdi></div>
          <div className="text-[12px] mt-0.5" style={{ color: 'var(--mu)' }}>{t('Bought {ago} ago', { ago: ago(w.closed_at, ar) })} · <bdi dir="ltr">{w.phone}</bdi></div>
          <div className="flex gap-2 mt-3 flex-wrap">
            <a className="gh" href={tel(w)}>{t('Call')}</a>
            <a className="btn flex-1" href={waFollow(w, s)} target="_blank" rel="noopener noreferrer">{t('WhatsApp')}</a>
            <button className="gh" style={{ background: 'var(--card)' }} onClick={() => done(w)}>{t('Mark Done')}</button>
          </div>
        </div>))}</div>
    </section>
  )
}
