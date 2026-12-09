import { useCallback, useEffect, useState } from 'react'
import { api } from './lib/api'
import Login from './components/Login'
import Shell, { TITLE } from './components/Shell'
import Hero from './components/Hero'
import Pulse from './components/Pulse'
import Calc from './components/Calc'
import Manager from './components/Manager'
import { Waitlist, Queue, FollowUps } from './components/Waitlist'
import { Toast } from './components/ui'
import { useI18n } from './lib/i18n'

// Session lives in memory only: closing/locking the app wipes the PIN. Auto-locks after 3 min idle.
function PromoterHome({ s, tab, setTab, say }) {
  const { t } = useI18n()
  const [tod, setTod] = useState({ shoppers_engaged: 0, closed_deals: 0, step_ups: 0, plus_ones: 0 }), [rows, setRows] = useState([]), [cat, setCat] = useState([])
  const refresh = useCallback(() => { api.today(s).then(setTod); api.wait(s).then(setRows).catch((e) => say(e.message)) }, [s])
  useEffect(() => { refresh(); api.catalog().then(setCat); const i = setInterval(refresh, 20000); return () => clearInterval(i) }, [refresh])  // 20 s poll = near-instant In Stock alerts
  const mat = rows.filter((w) => w.status === 'matched').length, e = tod.shoppers_engaged
  const body = tab === 'calc' ? <Calc /> : tab === 'wait' ? <Waitlist s={s} cat={cat} rows={rows} refresh={refresh} say={say} /> : <Pulse s={s} refresh={refresh} say={say} />
  return (
    <>
      <Hero label={t('Your engagements today')} kpi={e} cv={e ? ((tod.closed_deals / e) * 100).toFixed(1) : '0.0'} subs={[[t('Closed deals'), tod.closed_deals], [t('Step-ups'), tod.step_ups], [t('Plus-ones'), tod.plus_ones]]}
        vals={[e, tod.closed_deals, tod.step_ups, tod.plus_ones]} labels={[t('Engaged'), t('Closed'), t('Step-up'), t('Plus-one')]}
        banner={mat ? t('{n} of your waiting customers just got their model in stock. Action required.', { n: mat }) : t('No stock arrivals for your customers yet.')} bannerBtn={mat ? t('Open queue') : t('Add customer')} onBanner={() => setTab('wait')} />
      <FollowUps s={s} rows={rows} refresh={refresh} say={say} />
      <div className="grid xl:grid-cols-[1.35fr_1fr] gap-2 sm:gap-3">
        <section className="card p-4 sm:p-5"><h2 className="text-[15px] font-bold mb-3">{t(TITLE[tab])}</h2>{body}</section>
        <Queue s={s} rows={rows} refresh={refresh} say={say} setTab={setTab} />
      </div>
    </>
  )
}

export default function App() {
  const { t } = useI18n()
  const [s, setS] = useState(null), [tab, setTab] = useState('overview'), [msg, setMsg] = useState('')
  const say = useCallback((k, vars) => { setMsg(t(k, vars)); clearTimeout(window._t); window._t = setTimeout(() => setMsg(''), 2400) }, [t])
  const lock = () => { setS(null); setTab('overview') }
  useEffect(() => {
    if (!s) return
    let t; const reset = () => { clearTimeout(t); t = setTimeout(lock, 180000) }
    reset(); const ev = ['pointerdown', 'keydown']; ev.forEach((x) => addEventListener(x, reset))
    return () => { clearTimeout(t); ev.forEach((x) => removeEventListener(x, reset)) }
  }, [s])
  if (!s) return <Login onLogin={(v) => { setTab(v.role === 'manager' ? 'mgr' : 'overview'); setS(v) }} />
  return (
    <>
      <Shell s={s} tab={tab} setTab={setTab} onLock={lock}>
        {s.role === 'manager' ? <Manager s={s} say={say} /> : <PromoterHome key={s.id} s={s} tab={tab} setTab={setTab} say={say} />}
      </Shell>
      <Toast msg={msg} />
    </>
  )
}
