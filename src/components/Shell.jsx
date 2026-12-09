import { useState } from 'react'
import { Ic, ICON } from './ui'
import Prefs from './Prefs'
import { useI18n } from '../lib/i18n'

const NAV = { promoter: [['overview', 'Overview', 'pulse'], ['calc', 'Daily Value Calc', 'calc'], ['wait', 'Stock Waitlist', 'wait']], manager: [['mgr', 'Manager Dashboard', 'mgr']] }
export const TITLE = { overview: '30-Sec Pulse', calc: 'Daily Value Calculator', wait: 'Smart Stock Waitlist', mgr: 'Manager Dashboard' }

// Dual-rail layout. "Lock" is always visible (rail, panel, header) so shared devices stay safe.
export default function Shell({ s, tab, setTab, onLock, children }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false), nav = NAV[s.role]
  const go = (t) => { setTab(t); setOpen(false) }
  const initials = s.name.split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase()
  return (
    <div className="p-3 sm:p-6">
      <div className="mx-auto max-w-[1320px] rounded-[24px] p-2 sm:p-3" style={{ background: 'var(--cv)', boxShadow: '0 30px 80px -30px rgba(0,0,0,.35)' }}>
        <div className="flex gap-1.5 px-3 pb-2 pt-1">{['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <i key={c} className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />)}</div>
        <div className="flex gap-2 sm:gap-3 items-start">
          <aside className="w-14 shrink-0 sticky top-3"><div className="rounded-[22px] py-3 flex flex-col items-center gap-2" style={{ background: '#18181B', minHeight: 560 }}>
            <div className="w-10 h-10 rounded-full grid place-items-center text-white text-[13px] font-extrabold hd" style={{ background: 'var(--red)' }}>LG</div>
            <div className="h-3" />
            {nav.map(([k, n, i]) => <button key={k} aria-label={t(n)} title={t(n)} onClick={() => go(k)} className="w-11 h-11 rounded-xl grid place-items-center text-white" style={{ background: tab === k ? 'rgba(255,255,255,.16)' : 'transparent', opacity: tab === k ? 1 : .55 }}><Ic d={ICON[i]} /></button>)}
            <button aria-label={t('Lock')} title={t('Lock')} onClick={onLock} className="w-11 h-11 rounded-xl grid place-items-center text-white mt-auto" style={{ opacity: .8 }}><Ic d={ICON.lock} /></button>
            <div className="w-10 h-10 rounded-full grid place-items-center text-[11px] font-bold hd" style={{ background: '#FAFAFA', color: '#18181B' }} title={s.role === 'manager' ? t('Area Manager') : s.name}>{initials}</div>
          </div></aside>
          {open && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
          <aside className={'fixed lg:static z-30 top-0 bottom-0 start-0 w-72 lg:w-60 shrink-0 p-3 lg:p-0 transition-transform ' + (open ? '' : 'ltr:-translate-x-full rtl:translate-x-full lg:translate-x-0')}>
            <div className="card h-full lg:h-auto p-3 space-y-4">
              <div className="px-1"><div className="text-[13px] font-bold hd">{s.role === 'manager' ? t('Area Manager') : s.name}</div><div className="text-[11px]" style={{ color: 'var(--mu)' }}>{s.role === 'manager' ? t('Area Manager · all stores') : <bdi dir="ltr">{s.store}</bdi>}</div></div>
              <div><div className="lbl px-3 mb-1">{t('Workspace')}</div>{nav.map(([k, n]) => <button key={k} className={'row ' + (tab === k ? 'on' : '')} onClick={() => go(k)}>{t(n)}</button>)}</div>
              <button className="btn w-full" onClick={onLock}><Ic d={ICON.lock} s={16} />{t('Switch Account / Lock')}</button>
            </div>
          </aside>
          <main className="flex-1 min-w-0 space-y-2 sm:space-y-3">
            <header className="flex flex-wrap items-end justify-between gap-3 px-1 pb-1">
              <div className="flex items-start gap-2"><button aria-label={t('Open menu')} className="gh !px-0 w-12 lg:hidden" onClick={() => setOpen(true)}><Ic d={ICON.menu} /></button>
                <div><div className="lbl mb-2">{t('Area territory / {title}', { title: t(TITLE[tab]) })}</div><h1 className="text-3xl font-extrabold tracking-tight">{t(TITLE[tab])}</h1></div></div>
              <div className="flex items-center gap-2 flex-wrap"><Prefs /><button className="gh" onClick={onLock}><Ic d={ICON.lock} s={16} />{t('Lock')}</button></div>
            </header>
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
