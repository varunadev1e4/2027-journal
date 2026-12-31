import { useEffect, useState } from 'react'
import { fetchJournal } from './db'
import { hasContent } from './stats'
import { toKey } from './dates'
import { loadHabitsOrCopy } from './habits'
import { dayScore } from './score'
import { foodDay } from './food'

export default function History({ uid, open }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [days, setDays] = useState({})
  const [error, setError] = useState(false)
  const y = month.getFullYear(), m = month.getMonth()
  const count = new Date(y, m + 1, 0).getDate()

  useEffect(() => {
    let alive = true
    setDays({}); setError(false)
    Promise.all([fetchJournal(uid, toKey(new Date(y, m, 1)), toKey(new Date(y, m, count))), loadHabitsOrCopy(uid)])
      .then(([rows, habits]) => alive && setDays(Object.fromEntries(rows.filter((r) => hasContent(r.data))
        .map((r) => [r.entry_date, { score: dayScore(r.data, habits, r.entry_date), junk: foodDay(r.data) === 'junk' }]))))
      .catch(() => alive && setError(true))
    return () => { alive = false }
  }, [uid, y, m, count])

  const blanks = (month.getDay() + 6) % 7 // weeks start on Monday
  return (
    <section className="card">
      <header>
        <button aria-label="Previous month" onClick={() => setMonth(new Date(y, m - 1, 1))}>‹</button>
        <div><strong>{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong>
          <small>{Object.keys(days).length} {Object.keys(days).length === 1 ? 'day' : 'days'} written</small></div>
        <button aria-label="Next month" onClick={() => setMonth(new Date(y, m + 1, 1))}>›</button>
      </header>
      <p className="hint">The small number is your day rating. A dot means junk food.</p>
      {error && <p>Could not load. Check your internet.</p>}
      <div className="cal">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <b key={i}>{d}</b>)}
        {Array.from({ length: blanks }, (_, i) => <span key={'b' + i} />)}
        {Array.from({ length: count }, (_, i) => {
          const key = toKey(new Date(y, m, i + 1))
          return (
            <button key={key} className={days[key] ? 'on' : ''} onClick={() => open(key)}>
              {i + 1}<small>{days[key]?.score ?? ''}{days[key]?.junk && <span aria-label="ate junk"> •</span>}</small>
            </button>
          )
        })}
      </div>
    </section>
  )
}
