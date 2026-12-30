import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { toKey } from './dates'

export default function History({ uid, open }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [days, setDays] = useState({})
  const [error, setError] = useState(false)
  const y = month.getFullYear(), m = month.getMonth()
  const count = new Date(y, m + 1, 0).getDate()

  useEffect(() => {
    let alive = true
    setDays({}); setError(false)
    supabase.from('journal_entries').select('entry_date, score:data->score').eq('user_id', uid)
      .gte('entry_date', toKey(new Date(y, m, 1))).lte('entry_date', toKey(new Date(y, m, count)))
      .then(({ data, error }) => {
        if (!alive) return
        if (error) return setError(true)
        setDays(Object.fromEntries(data.map((r) => [r.entry_date, r])))
      })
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
      {error && <p>Could not load. Check your internet.</p>}
      <div className="cal">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <b key={i}>{d}</b>)}
        {Array.from({ length: blanks }, (_, i) => <span key={'b' + i} />)}
        {Array.from({ length: count }, (_, i) => {
          const key = toKey(new Date(y, m, i + 1))
          return (
            <button key={key} className={days[key] ? 'on' : ''} onClick={() => open(key)}>
              {i + 1}<small>{days[key]?.score ?? ''}</small>
            </button>
          )
        })}
      </div>
    </section>
  )
}
