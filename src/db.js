import { supabase } from './supabase'

// Supabase returns at most 1000 rows at a time, so read in pages
export async function fetchAll(table, uid, order, build = (q) => q) {
  const all = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(supabase.from(table).select('*').eq('user_id', uid)).order(order).order('id').range(from, from + 999)
    if (error) throw error
    all.push(...data)
    if (data.length < 1000) return all
  }
}
export const rupees = (v) => '₹' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export function saveFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export const csv = (head, rows) => '\ufeff' + [head, ...rows].map((r) => r.map((v) => {
  let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s
  return `"${s.replace(/"/g, '""')}"`
}).join(',')).join('\n')

// journal_entries has one row per day (no id column)
export async function fetchJournal(uid, start = '2000-01-01', end = '2999-12-31') {
  const all = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('journal_entries').select('entry_date, data').eq('user_id', uid)
      .gte('entry_date', start).lte('entry_date', end).order('entry_date').range(from, from + 999)
    if (error) throw error
    all.push(...data)
    if (data.length < 1000) return all
  }
}
