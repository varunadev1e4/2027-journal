import { useEffect, useState } from 'react'
import { fetchJournal } from './db'
import { toKey, fromKey } from './dates'
import { lists } from './lists'
import { foodDay, streaks } from './food'
import { rangeOf, shift } from './stats'
import Chart from './Chart.jsx'

export default function Food({ uid, open }) {
  const today = toKey(new Date())
  const [anchor, setAnchor] = useState(today)
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(false)
  useEffect(() => { fetchJournal(uid).then(setRows).catch(() => setError(true)) }, [uid])

  if (error) return <p>Could not load. Check your internet.</p>
  if (!rows) return <p>Loading…</p>

  const days = Object.fromEntries(rows.map((r) => [r.entry_date, foodDay(r.data)]).filter(([, v]) => v))
  const { current, best } = streaks(days, today)
  const [start, end] = rangeOf('month', anchor)
  const inMonth = Object.entries(days).filter(([k]) => k >= start && k <= end)
  const junk = inMonth.filter(([, v]) => v === 'junk').length
  const first = fromKey(start)
  const year = first.getFullYear()
  const months = Array.from({ length: 12 }, (_, i) => {
    const prefix = `${year}-${String(i + 1).padStart(2, '0')}`
    const found = Object.entries(days).filter(([k]) => k.startsWith(prefix))
    const d = new Date(year, i, 1)
    return {
      axis: d.toLocaleDateString('en-IN', { month: 'narrow' }),
      name: d.toLocaleDateString('en-IN', { month: 'long' }),
      value: found.length ? found.filter(([, v]) => v === 'junk').length : null,
    }
  })
  const history = rows.filter((r) => r.entry_date >= start && r.entry_date <= end && days[r.entry_date]).reverse()

  return (
    <>
      <div className="title-row"><h1>Food</h1></div>
      <section className="card">
        <div className="grid">
          <div className="tile"><span>No-junk streak now</span><strong>{current} {current === 1 ? 'day' : 'days'}</strong></div>
          <div className="tile"><span>Best streak</span><strong>{best} {best === 1 ? 'day' : 'days'}</strong></div>
        </div>
      </section>

      <header>
        <button aria-label="Previous month" onClick={() => setAnchor(shift('month', anchor, -1))}>‹</button>
        <div><strong>{first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong>
          <small>{junk} junk, {inMonth.length - junk} no-junk days</small></div>
        <button aria-label="Next month" onClick={() => setAnchor(shift('month', anchor, 1))}>›</button>
      </header>
      <section className="card">
        <div className="cal">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <b key={i}>{d}</b>)}
          {Array.from({ length: (first.getDay() + 6) % 7 }, (_, i) => <span key={'b' + i} />)}
          {Array.from({ length: fromKey(end).getDate() }, (_, i) => {
            const key = toKey(new Date(year, first.getMonth(), i + 1))
            const v = days[key]
            return (
              <button key={key} className={v || ''} aria-label={`${i + 1}: ${v === 'junk' ? 'ate junk' : v === 'clean' ? 'no junk' : 'nothing noted'}`} onClick={() => open(key)}>
                {i + 1}<small>{v === 'junk' ? '✕' : v === 'clean' ? '✓' : ''}</small>
              </button>
            )
          })}
        </div>
        <p className="hint">✓ no junk, ✕ ate junk. Tap a day to open it.</p>
      </section>

      <section className="card">
        <h2>Junk days in {year}</h2>
        <Chart key={year} kind="bar" points={months} format={(v) => String(Math.round(v * 10) / 10)} />
      </section>

      <section className="card">
        <h2>Food history</h2>
        {!history.length && <p className="hint">No food noted in this month.</p>}
        {history.map((r) => (
          <div key={r.entry_date} className="food-day">
            <strong>{fromKey(r.entry_date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</strong>
            {lists(r.data).meals.filter((m) => m.text || m.junk).map((m) => (
              <div key={m.id}>{m.label}: {m.text || 'not written'}{m.junk && <span className="junk-tag">Junk</span>}</div>
            ))}
          </div>
        ))}
      </section>
    </>
  )
}
