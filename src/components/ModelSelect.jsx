import { useMemo, useState } from 'react'
import { clean, key } from '../lib/models'

// Type-ahead model picker for the 210-model catalog: "OLED", "83", "GC-" or "x22" filter instantly.
export default function ModelSelect({ cat, value, onChange, placeholder = 'Search model: OLED, 83, GC-…' }) {
  const [q, setQ] = useState(''), [open, setOpen] = useState(false)
  const list = useMemo(() => {
    const a = clean(q), k = key(q)
    return !a ? cat : cat.filter((c) => c.model_code.includes(a) || key(c.model_code).includes(k))
  }, [q, cat])
  const pick = (c) => { onChange(c.model_code); setQ(''); setOpen(false) }
  return (
    <div className="relative">
      <input className="in" role="combobox" aria-expanded={open} aria-label="Model" value={open ? q : value || ''} placeholder={placeholder}
        onFocus={() => { setOpen(true); setQ('') }} onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && list[0]) { e.preventDefault(); pick(list[0]) } }} />
      {open && (
        <div className="absolute z-40 left-0 right-0 mt-1 rounded-2xl overflow-hidden" style={{ background: 'var(--card)', boxShadow: '0 12px 32px rgba(0,0,0,.25)' }}>
          <div className="px-3 py-2 text-[11px] font-semibold" style={{ color: 'var(--mu)', borderBottom: '1px solid var(--ln)' }}>{list.length} of {cat.length} models</div>
          <div className="max-h-60 overflow-y-auto">
            {list.map((c) => <button key={c.model_code} type="button" className="row" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)}>{c.model_code}</button>)}
            {!list.length && <div className="px-3 py-4 text-[13px]" style={{ color: 'var(--mu)' }}>No model matches “{q}”.</div>}
          </div>
        </div>
      )}
    </div>
  )
}
