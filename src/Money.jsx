import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { fetchAll, rupees } from './db'
import { toKey, fromKey } from './dates'
import { rangeOf, shift } from './stats'

const CATEGORIES = ['Food', 'Groceries', 'Travel', 'Bills', 'Shopping', 'Health', 'Books', 'Fun', 'Family', 'Other']
const METHODS = ['UPI', 'Cash', 'Card', 'Bank']
const blank = () => ({ amount: '', category: 'Food', method: 'UPI', note: '', spent_on: toKey(new Date()) })

export default function Money({ uid }) {
  const [anchor, setAnchor] = useState(toKey(new Date()))
  const [rows, setRows] = useState(null)
  const [settings, setSettings] = useState(null)
  const [form, setForm] = useState(blank)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [start, end] = rangeOf('month', anchor)

  const load = useCallback(() => fetchAll('expenses', uid, 'spent_on', (q) => q.gte('spent_on', start).lte('spent_on', end))
    .then((d) => setRows([...d].reverse())).catch(() => setMsg('Could not load. Check your internet, and that you ran supabase/update-2.sql.')), [uid, start, end])
  useEffect(() => { setRows(null); load() }, [load])
  useEffect(() => {
    supabase.from('money_settings').select('*').eq('user_id', uid).maybeSingle()
      .then(({ data, error }) => !error && setSettings({ budget: data?.budget ?? '', categories: data?.categories ?? CATEGORIES }))
  }, [uid])

  const categories = settings?.categories ?? CATEGORIES
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const total = (rows ?? []).reduce((t, r) => t + Number(r.amount), 0)
  const budget = Number(settings?.budget) || 0

  async function saveSettings(next) {
    const { error } = await supabase.from('money_settings').upsert({ user_id: uid, budget: next.budget === '' ? null : Number(next.budget), categories: next.categories })
    setMsg(error ? 'Not saved. Try again.' : 'Saved')
    if (!error) setSettings(next)
  }

  async function add(e) {
    e.preventDefault()
    if (!(Number(form.amount) > 0)) return setMsg('Enter an amount.')
    setBusy(true)
    const { id, ...f } = form
    const row = { user_id: uid, amount: Number(f.amount), category: f.category, method: f.method, note: f.note.trim(), spent_on: f.spent_on }
    const { error } = id ? await supabase.from('expenses').update(row).eq('id', id) : await supabase.from('expenses').insert(row)
    setBusy(false)
    if (error) return setMsg('Not saved. Try again.')
    setForm(blank()); setMsg('Saved')
    if (row.spent_on < start || row.spent_on > end) setAnchor(row.spent_on); else load()
  }

  async function remove() {
    if (!window.confirm('Delete this expense? This cannot be undone.')) return
    const { error } = await supabase.from('expenses').delete().eq('id', form.id)
    if (error) return setMsg('Not deleted. Try again.')
    setForm(blank()); load()
  }

  function addCategory() {
    const name = window.prompt('New category name')?.trim()
    if (!name) return
    if (!categories.includes(name)) saveSettings({ ...settings, categories: [...categories, name] })
    set('category', name)
  }
  function removeCategory() {
    if (categories.length > 1 && window.confirm(`Remove the category "${form.category}"? Old expenses keep it.`)) {
      const next = categories.filter((c) => c !== form.category)
      saveSettings({ ...settings, categories: next }); set('category', next[0])
    }
  }

  return (
    <>
      <div className="title-row"><h1>Money</h1></div>
      <form className="card" onSubmit={add}>
        <h2>{form.id ? 'Edit expense' : 'Add expense'}</h2>
        <label><span>Amount (₹)</span><input type="number" min="0" step="any" inputMode="decimal" value={form.amount} onChange={(e) => set('amount', e.target.value)} /></label>
        <span className="t">Category</span>
        <div className="row">
          {[...new Set([...categories, form.category])].map((c) => <button type="button" key={c} className={'chip' + (form.category === c ? ' on' : '')} onClick={() => set('category', c)}>{c}</button>)}
        </div>
        {settings && <div className="row">
          <button type="button" className="add" onClick={addCategory}>+ New category</button>
          {categories.includes(form.category) && <button type="button" className="add" onClick={removeCategory}>Remove “{form.category}”</button>}
        </div>}
        <span className="t">Paid by</span>
        <div className="row">{METHODS.map((m) => <button type="button" key={m} className={'chip' + (form.method === m ? ' on' : '')} onClick={() => set('method', m)}>{m}</button>)}</div>
        <div className="grid">
          <label><span>Date</span><input type="date" required value={form.spent_on} onChange={(e) => set('spent_on', e.target.value)} /></label>
          <label><span>Note</span><input value={form.note} onChange={(e) => set('note', e.target.value)} /></label>
        </div>
        <button className="primary" disabled={busy}>{form.id ? 'Save changes' : 'Add expense'}</button>
        {form.id && <div className="row"><button type="button" onClick={() => setForm(blank())}>Cancel</button><button type="button" className="danger" onClick={remove}>Delete</button></div>}
        {msg && <p role="status">{msg}</p>}
      </form>

      <header>
        <button aria-label="Previous month" onClick={() => setAnchor(shift('month', anchor, -1))}>‹</button>
        <div><strong>{fromKey(start).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong><small>{rupees(total)} spent</small></div>
        <button aria-label="Next month" onClick={() => setAnchor(shift('month', anchor, 1))}>›</button>
      </header>
      {settings && (
        <section className="card">
          <label><span>Monthly budget (₹)</span>
            <input type="number" min="0" value={settings.budget} onChange={(e) => setSettings({ ...settings, budget: e.target.value })} onBlur={() => saveSettings(settings)} /></label>
          {budget > 0 && <>
            <span className="track"><span className={total > budget ? 'over' : ''} style={{ width: Math.min(100, (total / budget) * 100) + '%' }} /></span>
            <span>{total > budget ? `⚠ Over budget by ${rupees(total - budget)}` : `${rupees(budget - total)} left`}</span>
          </>}
        </section>
      )}
      {!rows ? <p>Loading…</p> : !rows.length && <p className="hint">No expenses in this month.</p>}
      <ul className="list">
        {rows?.map((r) => (
          <li key={r.id}><button onClick={() => { setForm({ ...r, amount: String(r.amount) }); setMsg(''); window.scrollTo(0, 0) }}>
            <div><strong>{r.note || r.category}</strong><small>{fromKey(r.spent_on).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, {r.category}, {r.method}</small></div>
            <b>{rupees(r.amount)}</b>
          </button></li>
        ))}
      </ul>
    </>
  )
}
