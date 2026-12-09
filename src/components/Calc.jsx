import { useState } from 'react'
import { fmt } from './ui'
import { useI18n } from '../lib/i18n'
const PRE = [
  { n: 'UHD 55” → QNED 65”', low: 24500, up: 38500, f: 'a brighter, sharper QNED picture that stays stunning for years', a: 'صورة QNED أسطع وأوضح هتفضل مبهرة لسنين' },
  { n: 'Top-Mount → Side-by-Side', low: 38000, up: 85000, f: 'InstaView door and an inverter compressor built to last', a: 'باب InstaView وكمبروسور إنفرتر معمول يعيش' },
  { n: 'Washer 8 kg → 9 kg AI DD', low: 24000, up: 31500, f: 'AI DD motor that is gentler on fabrics and quieter', a: 'موتور AI DD ألطف على الهدوم وأهدى' },
]
export default function Calc() {
  const { t } = useI18n()
  const [pi, setPi] = useState(0), [low, setLow] = useState(PRE[0].low), [up, setUp] = useState(PRE[0].up), [days, setDays] = useState(1095)
  const diff = Math.max(0, up - low), daily = (diff / days).toFixed(2), yrs = days / 365, p = PRE[pi]
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">{PRE.map((x, i) => <button key={i} className={i === pi ? 'btn' : 'gh'} onClick={() => { setPi(i); setLow(x.low); setUp(x.up) }}><bdi dir="ltr">{x.n}</bdi></button>)}</div>
      <div className="grid grid-cols-2 gap-2">
        <label><span className="lbl block mb-1.5">{t('Lower price (EGP)')}</span><input className="in" type="number" inputMode="numeric" value={low} onChange={(e) => setLow(+e.target.value || 0)} /></label>
        <label><span className="lbl block mb-1.5">{t('Step-up price (EGP)')}</span><input className="in" type="number" inputMode="numeric" value={up} onChange={(e) => setUp(+e.target.value || 0)} /></label>
      </div>
      <div className="flex gap-2">{[365, 1095, 1825].map((d) => <button key={d} className={(d === days ? 'btn' : 'gh') + ' flex-1'} onClick={() => setDays(d)}>{t('{n}d', { n: fmt(d) })}</button>)}</div>
      <div className="rounded-2xl p-4 flex items-end justify-between" style={{ background: 'var(--cv)' }}>
        <div><div className="lbl mb-2">{t('Daily cost of stepping up')}</div><div className="num text-5xl font-extrabold">{daily}<span className="text-base font-semibold" style={{ color: 'var(--mu)' }}>{' ' + t('EGP/day')}</span></div></div>
        <span className="pill" style={{ background: '#D9F99D', color: '#365314' }}>{t('+{n} EGP total', { n: fmt(diff) })}</span>
      </div>
      <div className="rounded-2xl p-4 space-y-2 text-[13px] leading-relaxed" style={{ background: 'var(--cv)' }}>
        <div className="lbl">{t('“Back to basics” script')}</div>
        <p>For only EGP {fmt(diff)} more, that’s just <b>EGP {daily} a day</b> over {yrs} years, you get {p.f}.</p>
        <p dir="rtl" lang="ar">الفرق {fmt(diff)} جنيه بس، يعني <b>{daily} جنيه في اليوم</b> على {yrs} سنين، وتاخد {p.a}.</p>
      </div>
    </div>
  )
}
