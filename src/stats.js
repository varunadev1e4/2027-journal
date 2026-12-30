import { toKey, fromKey, addDays } from './dates'
import { lists } from './lists'

export const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v))
export const clock = (v) => { if (!v) return null; const [h, m] = v.split(':').map(Number); return h * 60 + m }
export const showClock = (v) => { const t = Math.round(v); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
const round = (v) => Math.round(v * 10) / 10

// how: 'avg' = average of days you filled, 'sum' = total
export const METRICS = [
  { key: 'weight', title: 'Weight', unit: 'kg', kind: 'line', how: 'avg' },
  { key: 'mood', title: 'Mood', unit: 'of 5', kind: 'line', how: 'avg', domain: [1, 5] },
  { key: 'score', title: 'Day score', unit: 'of 10', kind: 'line', how: 'avg', domain: [1, 10] },
  { key: 'wake', title: 'Wake up time', unit: '', kind: 'line', how: 'avg', read: clock, format: showClock },
  { key: 'sleep', title: 'Sleep', unit: 'hrs', kind: 'bar', how: 'avg' },
  { key: 'water', title: 'Water', unit: 'glasses', kind: 'bar', how: 'avg' },
  { key: 'exercise', title: 'Exercise', unit: 'min', kind: 'bar', how: 'sum' },
  { key: 'screen', title: 'Screen time', unit: 'hrs', kind: 'bar', how: 'avg' },
  { key: 'spent', title: 'Money spent', unit: '₹', kind: 'bar', how: 'sum' },
]
export const format = (m, v) => (v == null ? '–' : m.format ? m.format(v) : round(v).toLocaleString('en-IN'))

export function combine(values, how) {
  const v = values.filter((x) => x != null)
  if (!v.length) return null
  const total = v.reduce((a, b) => a + b, 0)
  return how === 'sum' ? total : total / v.length
}
export const valuesOf = (rows, m) => rows.map((r) => (m.read || num)(r.data[m.key]))

// true if anything was really filled in (ids and meal names do not count)
const filled = (v) => (v && typeof v === 'object'
  ? Object.entries(v).some(([k, x]) => k !== 'id' && k !== 'label' && filled(x))
  : v !== '' && v !== false && v != null && v !== 0)
export const hasContent = (data) => filled(data || {})

// [start, end] of the period that contains `anchor`
export function rangeOf(period, anchor) {
  const d = fromKey(anchor), y = d.getFullYear(), m = d.getMonth()
  if (period === 'week') { const start = addDays(anchor, -((d.getDay() + 6) % 7)); return [start, addDays(start, 6)] }
  if (period === 'month') return [toKey(new Date(y, m, 1)), toKey(new Date(y, m + 1, 0))]
  if (period === 'year') return [`${y}-01-01`, `${y}-12-31`]
  return ['2000-01-01', '2999-12-31']
}
export function shift(period, anchor, n) {
  const d = fromKey(anchor)
  if (period === 'week') return addDays(anchor, 7 * n)
  if (period === 'month') return toKey(new Date(d.getFullYear(), d.getMonth() + n, 1))
  return toKey(new Date(d.getFullYear() + n, 0, 1))
}

// One point per day (week, month) or per month (year, all time)
export function buckets(period, anchor, rows) {
  const short = (k, o) => fromKey(k).toLocaleDateString('en-IN', o)
  if (period === 'week' || period === 'month') {
    const [start, end] = rangeOf(period, anchor)
    const out = []
    for (let k = start; k <= end; k = addDays(k, 1)) {
      out.push({
        axis: period === 'week' ? short(k, { weekday: 'short' }) : String(fromKey(k).getDate()),
        name: short(k, { day: 'numeric', month: 'short' }),
        rows: rows.filter((r) => r.entry_date === k),
      })
    }
    return out
  }
  let months
  if (period === 'year') months = Array.from({ length: 12 }, (_, i) => `${anchor.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`)
  else {
    months = []
    if (rows.length) {
      const last = rows[rows.length - 1].entry_date.slice(0, 7)
      for (let d = fromKey(rows[0].entry_date.slice(0, 7) + '-01'); toKey(d).slice(0, 7) <= last; d.setMonth(d.getMonth() + 1)) months.push(toKey(d).slice(0, 7))
    }
  }
  return months.map((mk) => ({
    axis: short(mk + '-01', period === 'year' ? { month: 'narrow' } : { month: 'short', year: '2-digit' }),
    name: short(mk + '-01', { month: 'long', year: 'numeric' }),
    rows: rows.filter((r) => r.entry_date.startsWith(mk)),
  }))
}

export function toCSV(rows, habits) {
  const plain = ['weight', 'mood', 'score', 'wake', 'sleep', 'water', 'exercise', 'screen', 'spent', 'feelGood', 'day', 'learned', 'better']
  const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"` }
  const join = (items) => items.filter((x) => x.text).map((x) => x.text).join('; ')
  return [['date', ...plain, 'meals', 'grateful', 'tasks', 'tasks done', 'good things', 'habits done'].join(','), ...rows.map((r) => {
    const L = lists(r.data)
    return [r.entry_date, ...plain.map((f) => cell(r.data[f])),
      cell(L.meals.filter((m) => m.text).map((m) => `${m.label}: ${m.text}`).join('; ')),
      cell(join(L.grateful)), cell(join(L.tasks)), cell(join(L.tasks.filter((t) => t.done))), cell(join(L.good)),
      cell(habits.filter((h) => r.data.habits?.[h.id]).map((h) => h.name).join('; '))].join(',')
  })].join('\n')
}

// The period before. If this period is still running, cut the old one at the
// same day, so that 3 days are not compared with a full week.
export function previousRange(period, anchor, today) {
  const [start, end] = rangeOf(period, anchor)
  let [from, to] = rangeOf(period, shift(period, anchor, -1))
  if (today >= start && today < end) {
    let cut
    if (period === 'week') cut = addDays(today, -7)
    else {
      const d = fromKey(today)
      const y = d.getFullYear() - (period === 'year' ? 1 : 0), m = d.getMonth() - (period === 'month' ? 1 : 0)
      const last = new Date(y, m + 1, 0).getDate()
      cut = toKey(new Date(y, m, Math.min(d.getDate(), last)))
    }
    if (cut < to) to = cut
  }
  return [from, to]
}
