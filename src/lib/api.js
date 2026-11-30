import { supabase } from './supabase'
import { api as demo } from './demo'
// Every call carries the promoter id + PIN (or the manager PIN). The database
// re-verifies it inside each SECURITY DEFINER function; tables are not readable by anon.
const call = async (fn, args) => {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data
}
const live = {
  stores: () => call('pub_stores'),
  promoters: (s) => call('pub_promoters', { p_store: s }),
  catalog: () => call('pub_catalog'),
  loginP: (id, pin) => call('verify_promoter_pin', { p_id: id, p_pin: pin }),
  loginM: (pin) => call('verify_manager_pin', { p_pin: pin }),
  today: (s) => call('p_today', { p_id: s.id, p_pin: s.pin }),
  submit: (s, v) => call('p_submit_shift', { p_id: s.id, p_pin: s.pin, p_e: v.e, p_d: v.d, p_u: v.u, p_pl: v.p }),
  wait: (s) => call('p_waitlist', { p_id: s.id, p_pin: s.pin }),
  add: (s, f) => call('p_add_wait', { p_id: s.id, p_pin: s.pin, p_name: f.name, p_phone: f.phone, p_model: f.model }),
  status: (s, id, st) => call('p_set_status', { p_id: s.id, p_pin: s.pin, p_wl: id, p_status: st }),
  overview: (s) => call('m_overview', { p_pin: s.pin }),
  mwait: (s) => call('m_waitlist', { p_pin: s.pin }),
  reset: (s, id, np) => call('m_reset_pin', { p_pin: s.pin, p_id: id, p_new: np }),
  stock: (s, rows) => call('m_apply_stock', { p_pin: s.pin, p_rows: rows }),
}
export const LIVE = !!supabase
export const api = supabase ? live : demo
