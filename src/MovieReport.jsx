import { csv, saveFile } from './db'
import { buckets } from './stats'
import { Bars } from './MoneyReport.jsx'
import Chart from './Chart.jsx'
import { genresOf } from './Genres.jsx'

// count rows by a field, ignoring capital letters
const count = (rows, field) => Object.values(rows.reduce((m, r) => {
  const name = r[field].trim() || 'Not written'
  const key = name.toLowerCase()
  m[key] = [m[key]?.[0] ?? name, (m[key]?.[1] ?? 0) + 1]
  return m
}, {})).sort((a, b) => b[1] - a[1])

export default function MovieReport({ rows, prev, all, period, anchor }) {
  const rated = rows.filter((m) => m.rating)
  const points = buckets(period, anchor, rows.map((m) => ({ ...m, entry_date: m.watched })))
  const titles = (n) => `${n} ${n === 1 ? 'title' : 'titles'}`
  return (
    <>
      <section className="card">
        <h2>Summary</h2>
        <div className="grid">
          <div className="tile"><span>Movies watched</span><strong>{rows.filter((m) => m.kind === 'Movie').length}</strong></div>
          <div className="tile"><span>Series finished</span><strong>{rows.filter((m) => m.kind === 'Series').length}</strong></div>
          <div className="tile"><span>Average rating</span><strong>{rated.length ? (rated.reduce((t, m) => t + m.rating, 0) / rated.length).toFixed(1) : '–'}</strong></div>
          <div className="tile"><span>To watch</span><strong>{all.filter((m) => m.status === 'want').length}</strong>
            {period !== 'all' && <small>{prev.length} watched in the {period} before</small>}</div>
        </div>
      </section>
      {!rows.length ? <p className="hint">Nothing watched in this period.</p> : <>
        <section className="card">
          <h2>Watched over time</h2>
          <Chart key={period + anchor} kind="bar" format={(v) => String(Math.round(v * 10) / 10)}
            points={points.map((p) => ({ axis: p.axis, name: p.name, value: p.rows.length ? p.rows.length : null }))} />
        </section>
        <Bars title="By genre" format={titles} items={count(rows.flatMap((m) => (genresOf(m).length ? genresOf(m) : ['']).map((genre) => ({ genre }))), 'genre')} />
        <Bars title="By language" items={count(rows, 'language')} format={titles} />
        <Bars title="Where I watched" items={count(rows, 'platform')} format={titles} />
        <Bars title="Ratings" format={titles} items={[5, 4, 3, 2, 1].map((n) => [`${n} ★`, rated.filter((m) => m.rating === n).length])} />
        <section className="card"><h2>Watched</h2>{[...rows].reverse().map((m) => <p key={m.id}><strong>{m.title}</strong><br /><small>{m.watched}, {m.kind}</small></p>)}</section>
      </>}
      <button onClick={() => saveFile('movies.csv', csv(['title', 'type', 'genre', 'language', 'where', 'status', 'rating', 'watched on', 'at', 'review'],
        all.map((m) => [m.title, m.kind, m.genre, m.language, m.platform, m.status, m.rating, m.watched, m.progress, m.review])), 'text/csv')}>Download all movies (CSV)</button>
    </>
  )
}
