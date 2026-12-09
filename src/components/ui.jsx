import { useI18n } from '../lib/i18n'
export const fmt = (n) => Math.round(n).toLocaleString('en-US')
export const stLabel = (t, s) => t(s.replace('_', ' '))
export const egp = (p) => (p > 0 ? ` · EGP ${fmt(p)}` : '')   // real catalog has no prices yet: hide when 0
export const ago = (iso, ar) => { const m = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000)), u = m < 60 ? 'm' : m < 1440 ? 'h' : 'd', n = u === 'm' ? m : u === 'h' ? Math.round(m / 60) : Math.round(m / 1440); return ar ? `${n} ${{ m: 'د', h: 'س', d: 'ي' }[u]}` : n + u }
export const STATUS = { waiting: ['#FEF3C7', '#92400E', 25], matched: ['#FEE2E2', '#B91C1C', 60], notified: ['#DBEAFE', '#1E40AF', 80], closed_won: ['#D9F99D', '#365314', 100], expired: ['#E4E4E7', '#52525B', 100] }
export const isDue = (w) => w.status === 'closed_won' && !w.followup_done && w.followup_due_at && new Date(w.followup_due_at) <= Date.now()
// 1-click contact links. Egyptian mobiles 01xxxxxxxxx -> +20 1xxxxxxxxx
export const tel = (w) => `tel:+20${w.phone.slice(1)}`
const wa = (w, text) => `https://wa.me/20${w.phone.slice(1)}?text=` + encodeURIComponent(text)
export const waStock = (w, s) => wa(w, `أهلاً ${w.name}، معاك ${s.name} من ${s.store}. الموديل ${w.model_name} اللي طلبته وصل عندنا النهاردة ✅ تحب أحجزهولك؟`)
export const waFollow = (w, s) => wa(w, `أهلاً ${w.name}، معاك ${s.name} من ${s.store}. عدّى ١٠ أيام على شرائك ${w.model_name} ونتمنى يكون عاجبك 🌟 لو محتاج أي مساعدة في التشغيل أو عندك أي استفسار أنا تحت أمرك.`)
export const ICON = { pulse: 'M3 12h4l3-8 4 16 3-8h4', calc: 'M5 3h14v18H5zM8 7h8M8 12h2M12 12h2M8 16h2M12 16h2', wait: 'M4 6h16M4 12h16M4 18h10', mgr: 'M4 20V10M10 20V4M16 20v-7M22 20H2', menu: 'M4 6h16M4 12h16M4 18h16', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', back: 'M15 6l-6 6 6 6' }
export const Ic = ({ d, s = 20 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
export function Stepper({ label, v, on }) {
  const { t } = useI18n()
  return (
    <div className="rounded-2xl p-3" style={{ background: 'var(--cv)' }}>
      <div className="lbl mb-2">{label}</div>
      <div className="flex items-center justify-between gap-2">
        <button aria-label={t('Decrease') + ' ' + label} className="gh !px-0 w-14 h-14" onClick={() => on(-1)}><Ic d={ICON.minus} /></button>
        <span className="num text-4xl font-extrabold">{v}</span>
        <button aria-label={t('Increase') + ' ' + label} className="btn !px-0 w-14 h-14" onClick={() => on(1)}><Ic d={ICON.plus} /></button>
      </div>
    </div>
  )
}
export const Toast = ({ msg }) => msg ? (
  <div role="status" dir="auto" className="fixed left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full text-[13px] font-semibold" style={{ bottom: 'calc(env(safe-area-inset-bottom,0px) + 20px)', background: 'var(--btn)', color: 'var(--bi)', boxShadow: '0 12px 30px rgba(0,0,0,.3)' }}>{msg}</div>
) : null
