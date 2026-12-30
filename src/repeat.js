import { toKey, fromKey, addDays } from './dates'

// The next date after `after`, counted from the first date (so the 31st stays the 31st)
export function nextDue(first, repeat, after) {
  if (repeat === 'daily') return addDays(after, 1)
  const a = fromKey(first)
  for (let k = 1; ; k++) {
    let next
    if (repeat === 'weekly') next = addDays(first, 7 * k)
    else {
      const months = a.getMonth() + (repeat === 'monthly' ? k : 12 * k)
      const last = new Date(a.getFullYear(), months + 1, 0).getDate()
      next = toKey(new Date(a.getFullYear(), months, Math.min(a.getDate(), last)))
    }
    if (next > after) return next
  }
}
