import { supabase } from './supabase'
import { api as demo } from './demo'
// Every call carries the promoter id + PIN (or the manager PIN). The database re-verifies it
// inside each SECURITY DEFINER function; tables are closed to the browser.
const call = async (fn, args) => {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data
}
const pp = (s) => ({ p_id: s.id, p_pin: s.pin }), mp = (s) => ({ p_pin: s.pin })
const live = {
  branches: () => call('pub_branches'),
  promoters: (b) => call('pub_promoters', { p_branch: b }),
  catalog: () => call('pub_catalog'),
  loginP: (id, pin) => call('verify_promoter_pin', { p_id: id, p_pin: pin }),
  loginM: (pin) => call('verify_manager_pin', { p_pin: pin }),
  today: (s) => call('p_today', pp(s)),
  submit: (s, v) => call('p_submit_shift', { ...pp(s), p_e: v.e, p_d: v.d, p_u: v.u, p_pl: v.p }),
  wait: (s) => call('p_waitlist', pp(s)),
  add: (s, f) => call('p_add_wait', { ...pp(s), p_name: f.name, p_phone: f.phone, p_model: f.model }),
  walkin: (s, f) => call('p_walkin_sale', { ...pp(s), p_name: f.name, p_phone: f.phone, p_model: f.model }),
  close: (s, id) => call('p_close_won', { ...pp(s), p_wl: id }),
  done: (s, id) => call('p_followup_done', { ...pp(s), p_wl: id }),
  overview: (s) => call('m_overview', mp(s)),
  mwait: (s) => call('m_waitlist', mp(s)),
  bstock: (s) => call('m_branch_stock', mp(s)),
  setStock: (s, b, m, q) => call('m_set_stock', { ...mp(s), p_branch: b, p_model: m, p_qty: q }),
  stock: (s, rows, branch) => call('m_apply_stock', { ...mp(s), p_rows: rows, p_branch: branch || null }),
  clearStock: (s, b) => call('m_clear_branch_stock', { ...mp(s), p_branch: b }),
  reset: (s, id, np) => call('m_reset_pin', { ...mp(s), p_id: id, p_new: np }),
}
export const LIVE = !!supabase
export const api = supabase ? live : demo
