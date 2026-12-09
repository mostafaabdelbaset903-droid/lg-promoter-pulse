import { useState } from 'react'
import { api } from '../lib/api'
import { Stepper } from './ui'
import { useI18n } from '../lib/i18n'
const Z = { e: 0, d: 0, u: 0, p: 0 }
export default function Pulse({ s, refresh, say }) {
  const { t } = useI18n()
  const [v, setV] = useState(Z)
  const set = (k, x) => setV((o) => { const n = { ...o, [k]: Math.max(0, o[k] + x) }; n.d = Math.min(n.d, n.e); n.u = Math.min(n.u, n.d); n.p = Math.min(n.p, n.d); return n })
  const cv = v.e ? Math.round((v.d / v.e) * 1000) / 10 : 0
  const save = async () => { try { await api.submit(s, v); say('Shift saved · {d} deals from {e} engagements', { d: v.d, e: v.e }); setV(Z); refresh() } catch (e) { say(e.message) } }
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Stepper label={t('Shopper Engagements')} v={v.e} on={(x) => set('e', x)} />
        <Stepper label={t('Closed Deals')} v={v.d} on={(x) => set('d', x)} />
        <Stepper label={t('Step-Up Upgrades')} v={v.u} on={(x) => set('u', x)} />
        <Stepper label={t('Plus-One Cross-Sells')} v={v.p} on={(x) => set('p', x)} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="pill" style={{ background: cv >= 30 ? '#D9F99D' : '#FEE2E2', color: cv >= 30 ? '#365314' : '#B91C1C' }}>{t('Conversion {cv}%', { cv })}</span>
        <button className="btn flex-1 max-w-xs" disabled={!v.e} onClick={save}>{t('Submit Shift Report')}</button>
      </div>
    </div>
  )
}
