import { useEffect, useState } from 'react'
import { api, LIVE } from '../lib/api'
import Prefs from './Prefs'
import { useI18n } from '../lib/i18n'
import { Ic, ICON } from './ui'

// Cascading login: Store -> Name (that store only) -> personal 4-digit PIN. Manager PIN via "Area Manager".
export default function Login({ onLogin }) {
  const { t } = useI18n()
  const [stores, setStores] = useState([]), [st, setSt] = useState(''), [ps, setPs] = useState([])
  const [pid, setPid] = useState(''), [pin, setPin] = useState(''), [err, setErr] = useState(''), [mgr, setMgr] = useState(false)
  useEffect(() => { api.branches().then(setStores).catch((e) => setErr(e.message)) }, [])
  useEffect(() => { setPid(''); setPin(''); st ? api.promoters(st).then(setPs) : setPs([]) }, [st])
  const ready = mgr || pid
  const submit = async (v) => {
    try {
      const ok = mgr ? await api.loginM(v) : await api.loginP(pid, v)
      if (!ok) { setErr('Incorrect PIN'); return setPin('') }
      onLogin(mgr ? { role: 'manager', pin: v, name: 'Area Manager', store: 'All stores' }
        : { role: 'promoter', id: pid, pin: v, name: ps.find((p) => p.id === pid).full_name, store: stores.find((s) => s.id === st).name })
    } catch (e) { setErr(e.message); setPin('') }
  }
  const tap = (d) => { if (!ready) return; setErr(''); const n = d === 'x' ? pin.slice(0, -1) : (pin + d).slice(0, 4); setPin(n); if (n.length === 4) submit(n) }
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="card w-full max-w-sm p-6 space-y-4">
        <div className="flex justify-end"><Prefs /></div>
        <div className="flex items-center gap-3"><div className="w-11 h-11 rounded-full grid place-items-center text-white font-extrabold hd" style={{ background: 'var(--red)' }}>LG</div>
          <div><h1 className="text-xl font-extrabold">Promoter Pulse</h1><div className="text-[12px]" style={{ color: 'var(--mu)' }}>{mgr ? t('Area Manager access') : t('Sign in to your shift')}{!LIVE && ' · ' + t('demo mode')}</div></div></div>
        {!mgr && <>
          <select className="in" value={st} onChange={(e) => setSt(e.target.value)} aria-label={t('Store')}><option value="">{t('1 · Select store')}</option>{stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <select className="in" value={pid} disabled={!st} onChange={(e) => { setPid(e.target.value); setPin('') }} aria-label={t('Name')}><option value="">{t('2 · Select your name')}</option>{ps.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>
        </>}
        <div className="flex justify-center gap-3 py-1">{[0, 1, 2, 3].map((i) => <span key={i} className="w-3.5 h-3.5 rounded-full" style={{ background: i < pin.length ? 'var(--red)' : 'var(--ln)' }} />)}</div>
        <div className="text-center text-[12px] h-4" style={{ color: 'var(--red)' }}>{err && t(err)}</div>
        <div className="grid grid-cols-3 gap-2" style={{ opacity: ready ? 1 : .4 }}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'x'].map((d, i) => d === '' ? <span key={i} /> :
            <button key={i} aria-label={d === 'x' ? t('Delete') : d} className="gh !rounded-2xl !min-h-[56px] text-lg num" onClick={() => tap(d)}>{d === 'x' ? <Ic d={ICON.back} /> : d}</button>)}
        </div>
        <button className="w-full text-[12px] font-semibold py-2" style={{ color: 'var(--mu)' }} onClick={() => { setMgr(!mgr); setPin(''); setErr('') }}>{mgr ? t('← Promoter sign in') : t('Area Manager sign in')}</button>
      </div>
    </div>
  )
}
