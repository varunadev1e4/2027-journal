import { rupees, csv, saveFile } from './db'
import { buckets } from './stats'
import Chart from './Chart.jsx'

const sum = (rows) => rows.reduce((t, r) => t + Number(r.amount), 0)

export function Bars({ title, items, format }) {
  const max = Math.max(1, ...items.map((i) => i[1]))
  return (
    <section className="card">
      <h2>{title}</h2>
      {items.map(([name, value]) => (
        <div key={name}>
          <div className="habit-top"><span>{name}</span><span>{format(value)}</span></div>
          <div className="track"><div style={{ width: (value / max) * 100 + '%' }} /></div>
        </div>
      ))}
    </section>
  )
}
const group = (rows, field) => Object.entries(rows.reduce((m, r) => ({ ...m, [r[field]]: (m[r[field]] || 0) + Number(r.amount) }), {})).sort((a, b) => b[1] - a[1])

export default function MoneyReport({ rows, prev, period, anchor, days }) {
  if (!rows.length) return <p className="hint">No expenses in this period.</p>
  const total = sum(rows)
  const diff = total - sum(prev)
  const top = rows.reduce((a, b) => (Number(b.amount) > Number(a.amount) ? b : a))
  const points = buckets(period, anchor, rows.map((r) => ({ ...r, entry_date: r.spent_on })))
  return (
    <>
      <section className="card">
        <h2>Summary</h2>
        <div className="grid">
          <div className="tile"><span>Total spent</span><strong>{rupees(total)}</strong>
            {prev.length > 0 && <small>{diff >= 0 ? '▲' : '▼'} {rupees(Math.abs(diff))} vs {period} before</small>}</div>
          <div className="tile"><span>Average per day</span><strong>{rupees(Math.round(total / days))}</strong></div>
          <div className="tile"><span>Number of expenses</span><strong>{rows.length}</strong></div>
          <div className="tile"><span>Biggest</span><strong>{rupees(top.amount)}</strong><small>{top.note || top.category}</small></div>
        </div>
      </section>
      <section className="card">
        <h2>Spending over time</h2>
        <Chart key={period + anchor} kind="bar" format={(v) => rupees(Math.round(v))}
          points={points.map((p) => ({ axis: p.axis, name: p.name, value: p.rows.length ? sum(p.rows) : null }))} />
      </section>
      <Bars title="By category" items={group(rows, 'category')} format={(v) => `${rupees(v)} (${Math.round((v / total) * 100)}%)`} />
      <Bars title="By payment type" items={group(rows, 'method')} format={rupees} />
      <button onClick={() => saveFile(`expenses-${period}.csv`, csv(['date', 'amount', 'category', 'paid by', 'note'],
        rows.map((r) => [r.spent_on, r.amount, r.category, r.method, r.note])), 'text/csv')}>Download expenses (CSV)</button>
    </>
  )
}
