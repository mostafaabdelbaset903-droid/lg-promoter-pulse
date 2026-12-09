import { useI18n } from '../lib/i18n'
import { fmt } from './ui'
// Dotted-matrix bar chart: one column per value, tallest column highlighted in LG red.
export function Dots({ vals, labels }) {
  const W = 440, H = 150, n = vals.length, cw = W / n, mx = Math.max(...vals, 1), r = Math.min(3.4, cw / 2.7)
  const rows = vals.map((v) => (v > 0 ? Math.max(1, Math.round((v / mx) * 14)) : 0)), pk = vals.indexOf(mx)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" role="img" aria-label="Engagement chart">
      <line x1={cw * pk + cw / 2} x2={cw * pk + cw / 2} y1="4" y2={H - 18} stroke="var(--red)" strokeOpacity=".4" strokeDasharray="3 3" />
      {rows.map((v, i) => Array.from({ length: v }, (_, j) => <circle key={i + '-' + j} cx={cw * i + cw / 2} cy={H - 22 - j * 9} r={r} fill={i === pk && j >= v - 3 ? 'var(--red)' : 'var(--ink)'} opacity={i === pk ? 1 : .85} />))}
      {labels.map((t, i) => <text key={i} x={cw * i + cw / 2} y={H - 6} textAnchor="middle" fontSize="9" fill="var(--mu)">{t}</text>)}
    </svg>
  )
}
export default function Hero({ label, kpi, cv, subs, vals, labels, banner, onBanner, bannerBtn }) {
  const { t } = useI18n()
  return (
    <section className="card p-4 sm:p-5">
      <div className="lbl mb-2">{label}</div>
      <div className="grid md:grid-cols-[minmax(0,.9fr)_minmax(0,1.4fr)] gap-4 items-center">
        <div>
          <div className="num font-extrabold leading-none text-[72px] sm:text-[88px]">{fmt(kpi)}</div>
          <span className="pill inline-block mt-2" style={{ background: '#D9F99D', color: '#365314' }}>{t('Conversion {cv}%', { cv })}</span>
          <div className="mt-4 space-y-2 text-[13px]">{subs.map(([a, b]) => <div key={a} className="flex justify-between max-w-[260px]"><span style={{ color: 'var(--mu)' }}>{a}</span><b className="num">{b}</b></div>)}</div>
        </div>
        <div className="h-44 sm:h-52" dir="ltr"><Dots vals={vals} labels={labels} /></div>
      </div>
      <div className="mt-4 rounded-2xl p-3 flex items-center justify-between gap-3 flex-wrap" style={{ background: 'var(--btn)', color: 'var(--bi)' }}>
        <div className="flex items-center gap-3 text-[13px]"><span className="w-7 h-7 rounded-full grid place-items-center text-white font-bold shrink-0" style={{ background: 'var(--red)' }}>!</span>{banner}</div>
        <button className="btn !min-h-[40px]" style={{ background: 'var(--red)', color: '#fff' }} onClick={onBanner}>{bannerBtn}</button>
      </div>
    </section>
  )
}
