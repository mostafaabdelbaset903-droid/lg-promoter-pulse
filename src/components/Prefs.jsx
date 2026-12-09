import { useI18n } from '../lib/i18n'

// ☀️/🌙 theme switch and عربي/EN language switch. Fixed LTR order so the controls never move when the page flips to RTL.
export default function Prefs() {
  const { lang, setLang, theme, setTheme, t } = useI18n()
  const seg = (on) => ({ background: on ? 'var(--btn)' : 'transparent', color: on ? 'var(--bi)' : 'var(--ink)' })
  const box = { background: 'var(--cv)', border: '1px solid var(--ln)' }
  return (
    <div className="flex items-center gap-2" dir="ltr">
      <div className="flex p-1 rounded-full" style={box} role="group" aria-label={t('Theme')}>
        {[['light', '☀️', 'Light mode'], ['dark', '🌙', 'Dark mode']].map(([k, i, n]) => (
          <button key={k} type="button" aria-pressed={theme === k} aria-label={t(n)} title={t(n)} className="min-w-[44px] min-h-[40px] rounded-full text-[16px]" style={seg(theme === k)} onClick={() => setTheme(k)}>{i}</button>))}
      </div>
      <div className="flex p-1 rounded-full" style={box} role="group" aria-label={t('Language')}>
        {[['ar', 'عربي'], ['en', 'EN']].map(([k, n]) => (
          <button key={k} type="button" aria-pressed={lang === k} className="min-w-[48px] min-h-[40px] rounded-full text-[13px] font-bold px-2" style={seg(lang === k)} onClick={() => setLang(k)}>{n}</button>))}
      </div>
    </div>
  )
}
