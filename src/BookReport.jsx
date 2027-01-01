import { csv, saveFile } from './db'
import { buckets } from './stats'
import { Bars } from './MoneyReport.jsx'
import Chart from './Chart.jsx'
import { genresOf } from './Genres.jsx'

const pages = (rows) => rows.reduce((t, b) => t + (b.pages || 0), 0)

// how many books in each genre (a book with two genres counts in both)
const byGenre = (rows) => Object.entries(rows.flatMap((b) => (genresOf(b).length ? genresOf(b) : ['Not written']))
  .reduce((m, g) => ({ ...m, [g]: (m[g] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])

export default function BookReport({ rows, prev, all, period, anchor }) {
  const rated = rows.filter((b) => b.rating)
  const points = buckets(period, anchor, rows.map((b) => ({ ...b, entry_date: b.finished })))
  const chart = (title, value) => (
    <section className="card">
      <h2>{title}</h2>
      <Chart key={title + period + anchor} kind="bar" format={(v) => String(Math.round(v * 10) / 10)}
        points={points.map((p) => ({ axis: p.axis, name: p.name, value: p.rows.length ? value(p.rows) : null }))} />
    </section>
  )
  return (
    <>
      <section className="card">
        <h2>Summary</h2>
        <div className="grid">
          <div className="tile"><span>Books finished</span><strong>{rows.length}</strong>{period !== 'all' && <small>{prev.length} in the {period} before</small>}</div>
          <div className="tile"><span>Pages in finished books</span><strong>{pages(rows).toLocaleString('en-IN')}</strong></div>
          <div className="tile"><span>Average rating</span><strong>{rated.length ? (rated.reduce((t, b) => t + b.rating, 0) / rated.length).toFixed(1) : '–'}</strong></div>
          <div className="tile"><span>Reading now</span><strong>{all.filter((b) => b.status === 'reading').length}</strong><small>{all.filter((b) => b.status === 'want').length} to read</small></div>
        </div>
      </section>
      {!rows.length ? <p className="hint">No finished books in this period.</p> : <>
        {chart('Books finished', (r) => r.length)}
        {chart('Pages', pages)}
        <Bars title="By genre" format={(v) => `${v} ${v === 1 ? 'book' : 'books'}`} items={byGenre(rows)} />
        <Bars title="Ratings" format={(v) => `${v} ${v === 1 ? 'book' : 'books'}`} items={[5, 4, 3, 2, 1].map((n) => [`${n} ★`, rated.filter((b) => b.rating === n).length])} />
        <section className="card"><h2>Finished</h2>{[...rows].reverse().map((b) => <p key={b.id}><strong>{b.title}</strong><br /><small>{b.finished}{b.author && `, ${b.author}`}</small></p>)}</section>
      </>}
      <button onClick={() => saveFile('books.csv', csv(['title', 'author', 'genre', 'status', 'rating', 'pages', 'started', 'finished', 'review'],
        all.map((b) => [b.title, b.author, b.genre, b.status, b.rating, b.pages, b.started, b.finished, b.review])), 'text/csv')}>Download all books (CSV)</button>
    </>
  )
}
