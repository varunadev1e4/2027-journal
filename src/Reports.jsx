import { useEffect, useState } from 'react'
import { toKey, fromKey } from './dates'
import { loadHabitsOrCopy } from './habits'
import { lists } from './lists'
import { METRICS, format, combine, valuesOf, hasContent, rangeOf, shift, previousRange, buckets, toCSV } from './stats'
import Chart from './Chart.jsx'
import { fetchAll, fetchJournal } from './db'
import { withScores } from './score'
import MoneyReport from './MoneyReport.jsx'
import BookReport from './BookReport.jsx'
import MovieReport from './MovieReport.jsx'

const PERIODS = [['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['all', 'All']]

const KINDS = [['journal', 'Journal'], ['money', 'Money'], ['books', 'Books'], ['movies', 'Movies']]

async function fetchRows(kind, uid, start, end) {
  if (kind === 'money') return fetchAll('expenses', uid, 'spent_on', (q) => q.gte('spent_on', start).lte('spent_on', end))
  if (kind === 'books') return fetchAll('books', uid, 'finished', (q) => q.eq('status', 'finished').gte('finished', start).lte('finished', end))
  if (kind === 'movies') return fetchAll('movies', uid, 'watched', (q) => q.eq('status', 'watched').gte('watched', start).lte('watched', end))
  return (await fetchJournal(uid, start, end)).filter((r) => hasContent(r.data))
}

// days that have passed in this period, for "average per day"
function daysIn(start, end, rows) {
  const today = toKey(new Date())
  const from = start === '2000-01-01' && rows.length ? rows[0].spent_on : start
  const to = end > today && today >= from ? today : end === '2999-12-31' && rows.length ? rows[rows.length - 1].spent_on : end
  return Math.max(1, Math.round((fromKey(to) - fromKey(from)) / 86400000) + 1)
}

export default function Reports({ uid }) {
  const [kind, setKind] = useState('journal')
  const [period, setPeriod] = useState('week')
  const [anchor, setAnchor] = useState(toKey(new Date()))
  const [result, setResult] = useState(null)
  const [error, setError] = useState(false)
  const [habits, setHabits] = useState([])
  const [start, end] = rangeOf(period, anchor)

  useEffect(() => { loadHabitsOrCopy(uid).then(setHabits).catch(() => {}) }, [uid])
  useEffect(() => {
    let alive = true
    setResult(null); setError(false)
    const before = period === 'all' ? Promise.resolve([]) : fetchRows(kind, uid, ...previousRange(period, anchor, toKey(new Date())))
    Promise.all([fetchRows(kind, uid, start, end), before, kind === 'books' || kind === 'movies' ? fetchAll(kind, uid, 'created_at') : []])
      .then(([rows, prev, all]) => alive && setResult({ kind, period, anchor, rows, prev, all }))
      .catch(() => alive && setError(true))
    return () => { alive = false }
  }, [uid, kind, period, start, end])

  const d = (k, o) => fromKey(k).toLocaleDateString('en-IN', o)
  const title = {
    week: `${d(start, { day: 'numeric', month: 'short' })} – ${d(end, { day: 'numeric', month: 'short', year: 'numeric' })}`,
    month: d(start, { month: 'long', year: 'numeric' }),
    year: start.slice(0, 4),
    all: 'All time',
  }[period]

  function download() {
    const url = URL.createObjectURL(new Blob(['\ufeff' + toCSV(withScores(result.rows, habits), habits)], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url; a.download = `journal-${period}-${period === 'all' ? toKey(new Date()) : start}.csv`; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <>
      <div className="periods">
        {KINDS.map(([id, name]) => <button key={id} className={kind === id ? 'on' : ''} onClick={() => { setKind(id); setResult(null) }}>{name}</button>)}
      </div>
      <div className="periods">
        {PERIODS.map(([id, name]) => <button key={id} className={period === id ? 'on' : ''} onClick={() => setPeriod(id)}>{name}</button>)}
      </div>
      <header>
        <button aria-label="Previous" disabled={period === 'all'} onClick={() => setAnchor(shift(period, anchor, -1))}>‹</button>
        <strong>{title}</strong>
        <button aria-label="Next" disabled={period === 'all'} onClick={() => setAnchor(shift(period, anchor, 1))}>›</button>
      </header>
      {error && <p>Could not load. Check your internet{kind !== 'journal' && ', and that you ran the SQL files'}.</p>}
      {!result && !error && <p>Loading…</p>}
      {result?.period === period && result?.kind === 'journal' && kind === 'journal' && <Report {...result} rows={withScores(result.rows, habits)} prev={withScores(result.prev, habits)} habits={habits} download={download} />}
      {result?.kind === 'money' && kind === 'money' && <MoneyReport {...result} days={daysIn(...rangeOf(result.period, result.anchor), result.rows)} />}
      {result?.period === period && result?.kind === 'books' && kind === 'books' && <BookReport {...result} />}
      {result?.period === period && result?.kind === 'movies' && kind === 'movies' && <MovieReport {...result} />}
    </>
  )
}

function Report({ rows, prev, period, anchor, habits, download }) {
  if (!rows.length) return <p className="hint">Nothing written in this period yet.</p>
  const points = buckets(period, anchor, rows)
  const all = rows.map((r) => ({ date: r.entry_date, ...lists(r.data), learned: r.data.learned }))
  const tasks = all.flatMap((d) => d.tasks.filter((t) => t.text).map((t) => !!t.done))
  const meals = all.reduce((t, d) => t + d.meals.filter((m) => m.text).length, 0)
  const notes = all.flatMap((d) => [...d.good.map((g) => ({ kind: 'Good', v: g.text, date: d.date })), { kind: 'Learned', v: d.learned, date: d.date }])
    .filter((n) => n.v).reverse()

  // Change in average (or total) compared with the period before
  const change = (m, now) => {
    const before = combine(valuesOf(prev, m), m.how)
    if (now == null || before == null) return null
    const diff = Math.round((now - before) * 10) / 10
    if (diff === 0) return 'same as before'
    const size = m.key === 'wake' ? `${Math.round(Math.abs(diff))} min` : Math.abs(diff).toLocaleString('en-IN')
    return `${diff > 0 ? '▲' : '▼'} ${size} vs ${period} before`
  }

  return (
    <>
      <section className="card">
        <h2>Summary</h2>
        <div className="grid">
          <Tile label="Days written" value={rows.length} />
          <Tile label="Tasks done" value={tasks.length ? `${tasks.filter(Boolean).length} / ${tasks.length}` : '–'} />
          <Tile label="Meals noted" value={meals} />
          {METRICS.map((m) => {
            const now = combine(valuesOf(rows, m), m.how)
            return <Tile key={m.key} label={`${m.how === 'sum' ? 'Total' : 'Avg'} ${m.title.toLowerCase()}`}
              value={now == null ? '–' : `${format(m, now)}${m.unit ? ' ' + m.unit : ''}`} note={change(m, now)} />
          })}
        </div>
      </section>

      <section className="card">
        <h2>Habits</h2>
        {habits.map((h) => {
          // days written since the habit was added
          const days = rows.filter((r) => !h.since || r.entry_date >= h.since || r.data.habits?.[h.id])
          const done = days.filter((r) => r.data.habits?.[h.id]).length
          const pct = days.length ? Math.round((done / days.length) * 100) : 0
          return (
            <div key={h.id}>
              <div className="habit-top"><span>{h.name}</span><span>{done}/{days.length} days · {pct}%</span></div>
              <div className="track"><div style={{ width: pct + '%' }} /></div>
            </div>
          )
        })}
      </section>

      {METRICS.map((m) => (
        <section className="card" key={m.key + period + anchor}>
          <h2>{m.title}{m.unit && ` (${m.unit})`}</h2>
          {(period === 'year' || period === 'all') && <span className="hint">{m.how === 'sum' ? 'Total' : 'Average'} for each month</span>}
          <Chart kind={m.kind} domain={m.domain} format={(v) => format(m, v)}
            points={points.map((p) => ({ axis: p.axis, name: p.name, value: combine(valuesOf(p.rows, m), m.how) }))} />
        </section>
      ))}

      {notes.length > 0 && (
        <details className="card">
          <summary>Good things and lessons ({notes.length})</summary>
          {notes.map((n, i) => <p key={i}><small>{n.date} · {n.kind}</small><br />{n.v}</p>)}
        </details>
      )}

      <details className="card">
        <summary>Table view</summary>
        <div className="scroll">
          <table>
            <thead><tr><th>{period === 'week' || period === 'month' ? 'Date' : 'Month'}</th>{METRICS.map((m) => <th key={m.key}>{m.title}</th>)}</tr></thead>
            <tbody>
              {points.filter((p) => p.rows.length).map((p) => (
                <tr key={p.name}><th>{p.name}</th>{METRICS.map((m) => <td key={m.key}>{format(m, combine(valuesOf(p.rows, m), m.how))}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <button onClick={download}>Download data (CSV for Excel)</button>
    </>
  )
}

const Tile = ({ label, value, note }) => (
  <div className="tile"><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>
)
