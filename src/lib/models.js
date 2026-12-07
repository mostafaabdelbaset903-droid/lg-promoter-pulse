// Model-code + stock-CSV normalization. Matching ignores case, spaces, NBSP, zero-width chars and punctuation,
// so "GC.X22FFQAB", "gc-x22ffqab" and "GC X22FFQAB" all resolve to the catalog code GC-X22FFQAB.
export const clean = (s = '') => String(s ?? '').replace(/[\u00A0\u200B-\u200D\uFEFF]/g, ' ').trim().toUpperCase()
export const key = (s = '') => clean(s).replace(/[^A-Z0-9]/g, '')
export const makeResolver = (cat) => { const m = new Map(cat.map((c) => [key(c.model_code), c.model_code])); return (raw) => m.get(key(raw)) || null }

// Accepts the 3-column format (BRANCH_CODE, MODEL_CODE, QUANTITY) or the 2-column format (Model_Code, Qty).
// Rows without a branch column get `branchId` (the branch selected in the dropdown). Headers are case/punctuation-insensitive.
export function normalizeRows(data, cat, branchId) {
  const resolve = makeResolver(cat), rows = [], bad = []
  data.forEach((row) => {
    const o = {}; Object.entries(row).forEach(([k, v]) => { o[key(k)] = v })
    const rawModel = o.MODELCODE ?? o.MODEL, rawQty = o.QUANTITY ?? o.QTY ?? o.QTYAVAILABLE ?? o.STOCK
    if (!clean(rawModel) && !clean(rawQty)) return                                     // blank line
    const model = resolve(rawModel); if (!model) return bad.push('model:' + clean(rawModel))
    const q = Number(String(rawQty ?? '').replace(/[\u00A0\u200B-\u200D\uFEFF\s,]/g, ''))
    if (!Number.isFinite(q) || q < 0) return bad.push('qty:' + model)
    const r = { model_code: model, quantity: String(Math.round(q)) }
    const b = clean(o.BRANCHCODE ?? ''), bid = String(o.BRANCHID ?? '').trim()
    if (b) r.branch_code = b; else if (bid) r.branch_id = bid; else r.branch_id = branchId
    rows.push(r)
  })
  return { rows, bad }
}
