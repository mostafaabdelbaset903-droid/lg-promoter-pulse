import { Fragment, cloneElement, createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { AR } from './ar'

// Language (en | ar) + theme (light | dark), both persisted in localStorage. Light is the default theme.
const Ctx = createContext(null)
const read = (k, d) => { try { return localStorage.getItem(k) || d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } }

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => read('lgpp-lang', 'en')), [theme, setTheme] = useState(() => read('lgpp-theme', 'light'))
  useEffect(() => { const d = document.documentElement; d.lang = lang; d.dir = lang === 'ar' ? 'rtl' : 'ltr'; write('lgpp-lang', lang) }, [lang])
  useEffect(() => { document.documentElement.dataset.theme = theme; write('lgpp-theme', theme) }, [theme])
  // t('English key {var}', { var }) -> Arabic when lang = ar. Latin text (codes, branch names) is wrapped in LTR isolates so it never scrambles.
  const t = useCallback((key, vars) => {
    const tpl = (lang === 'ar' && AR[key]) || key
    if (!vars) return tpl
    let el = false
    const out = tpl.split(/(\{\w+\})/g).map((p, i) => {
      const m = p.match(/^\{(\w+)\}$/); if (!m) return p
      const v = vars[m[1]]
      if (v !== null && typeof v === 'object') { el = true; return cloneElement(v, { key: i }) }
      const s = String(v ?? ''); return lang === 'ar' && /[A-Za-z]/.test(s) ? '\u2066' + s + '\u2069' : s
    })
    return el ? createElement(Fragment, null, ...out) : out.join('')
  }, [lang])
  const v = useMemo(() => ({ lang, ar: lang === 'ar', setLang, theme, setTheme, t }), [lang, theme, t])
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}
export const useI18n = () => useContext(Ctx)
