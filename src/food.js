import { lists } from './lists'
import { addDays } from './dates'

// 'junk', 'clean' (food noted, no junk) or null (nothing noted)
export function foodDay(data) {
  const meals = lists(data).meals.filter((m) => m.text || m.junk)
  return meals.length ? (meals.some((m) => m.junk) ? 'junk' : 'clean') : null
}

// days: { 'YYYY-MM-DD': 'junk' | 'clean' }. A day with no food noted breaks a streak,
// except today, because today may not be filled in yet.
export function streaks(days, today) {
  let current = 0
  for (let k = days[today] ? today : addDays(today, -1); days[k] === 'clean'; k = addDays(k, -1)) current++
  let best = 0, run = 0, last = null
  for (const k of Object.keys(days).filter((d) => d <= today).sort()) {
    run = days[k] !== 'clean' ? 0 : last === addDays(k, -1) ? run + 1 : 1
    if (days[k] === 'clean') last = k
    best = Math.max(best, run)
  }
  return { current, best }
}
