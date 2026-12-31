import { lists } from './lists'

// The day is rated out of 10 from what you entered. Each part has points.
// Something you did not fill in gets 0 points. Tasks and habits are left out if you have none.
export function scoreParts(data, habits, date) {
  const L = lists(data)
  const mine = habits.filter((h) => !h.since || date >= h.since || data.habits?.[h.id])
  const tasks = L.tasks.filter((t) => t.text)
  const meals = L.meals.filter((m) => m.text || m.junk)
  const sleep = Number(data.sleep) || 0
  const clamp = (v) => Math.max(0, Math.min(1, v))
  const written = [data.day, data.learned, data.better, data.feelGood, ...L.good.map((g) => g.text), ...L.grateful.map((g) => g.text)].some((t) => t?.trim())
  return [
    mine.length && ['Habits', 4, mine.filter((h) => data.habits?.[h.id]).length / mine.length],
    tasks.length && ['Tasks', 2, tasks.filter((t) => t.done).length / tasks.length],
    // full points for 7 to 9 hours, then less for each hour away
    ['Sleep', 1, sleep ? clamp(1 - Math.max(7 - sleep, sleep - 9, 0) / 3) : 0],
    ['Water (8 glasses)', 1, clamp((Number(data.water) || 0) / 8)],
    ['Exercise (30 min)', 1, clamp((Number(data.exercise) || 0) / 30)],
    ['No junk food', 1, meals.length && !meals.some((m) => m.junk) ? 1 : 0],
    ['Mood', 1, data.mood ? (data.mood - 1) / 4 : 0],
    ['Journal written', 1, written ? 1 : 0],
  ].filter(Boolean).map(([name, max, value]) => ({ name, max, got: value * max }))
}

// null when nothing at all was entered
export function dayScore(data, habits, date) {
  const { score, ...entries } = data // ignore scores saved by the old slider
  const used = (v) => (v && typeof v === 'object'
    ? Object.entries(v).some(([k, x]) => k !== 'id' && k !== 'label' && used(x))
    : v !== '' && v !== false && v != null && v !== 0)
  if (!used(entries)) return null
  const parts = scoreParts(data, habits, date)
  return Math.round((parts.reduce((t, p) => t + p.got, 0) / parts.reduce((t, p) => t + p.max, 0)) * 100) / 10
}
export const withScores = (rows, habits) => rows.map((r) => ({ ...r, data: { ...r.data, score: dayScore(r.data, habits, r.entry_date) } }))
