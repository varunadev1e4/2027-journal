import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { fetchAll } from './db'
import { toKey, fromKey } from './dates'
import { nextDue } from './repeat'

const when = (k) => fromKey(k).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

export function useTodos(uid) {
  const [todos, setTodos] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => fetchAll('todos', uid, 'due').then((d) => { setError(''); setTodos(d) })
    .catch(() => setError('Could not load to-dos. Check your internet, and that you ran supabase/update-2.sql.')), [uid])
  useEffect(() => { load() }, [load])
  async function run(query) {
    const { error } = await query
    if (error) setError('Not saved. Try again.'); else await load()
    return !error
  }
  // a repeating task moves to its next date instead of being finished
  const tick = (t) => run(supabase.from('todos').update(
    !t.done && t.repeat !== 'none' && t.due ? { due: nextDue(t.first_due, t.repeat, t.due > toKey(new Date()) ? t.due : toKey(new Date())) } : { done: !t.done }).eq('id', t.id))
  return { todos, error, run, tick }
}

export function TodoRow({ t, tick, remove }) {
  const late = !t.done && t.due && t.due < toKey(new Date())
  return (
    <li className="todo">
      <input type="checkbox" aria-label={`Done: ${t.title}`} checked={t.done} onChange={() => tick(t)} />
      <div><strong>{t.title}</strong>
        {t.due && <small className={late ? 'late' : ''}>{late ? '⚠ Late, ' : ''}{when(t.due)}{t.repeat !== 'none' && `, repeats ${t.repeat}`}</small>}</div>
      {remove && <button aria-label={`Delete ${t.title}`} onClick={() => remove(t)}>×</button>}
    </li>
  )
}

export default function Todos({ uid }) {
  const { todos, error, run, tick } = useTodos(uid)
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const [repeat, setRepeat] = useState('none')

  async function add(e) {
    e.preventDefault()
    if (!title.trim()) return
    const date = due || (repeat === 'none' ? null : toKey(new Date()))
    if (await run(supabase.from('todos').insert({ user_id: uid, title: title.trim(), due: date, first_due: date, repeat }))) { setTitle(''); setDue(''); setRepeat('none') }
  }
  const remove = (t) => window.confirm(`Delete "${t.title}"?`) && run(supabase.from('todos').delete().eq('id', t.id))
  const today = toKey(new Date())
  const open = (todos ?? []).filter((t) => !t.done)
  const groups = [
    ['Today and late', open.filter((t) => t.due && t.due <= today)],
    ['Coming up', open.filter((t) => t.due && t.due > today)],
    ['Any time', open.filter((t) => !t.due)],
    ['Done', (todos ?? []).filter((t) => t.done)],
  ]

  return (
    <>
      <div className="title-row"><h1>To-do</h1></div>
      <form className="card" onSubmit={add}>
        <input aria-label="New task" placeholder="Task, bill or birthday" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid">
          <label><span>Date (optional)</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
          <label><span>Repeat</span><select value={repeat} onChange={(e) => setRepeat(e.target.value)}>
            {['none', 'daily', 'weekly', 'monthly', 'yearly'].map((r) => <option key={r} value={r}>{r === 'none' ? 'Do not repeat' : r}</option>)}
          </select></label>
        </div>
        <button className="primary">Add</button>
      </form>
      {error && <p>{error}</p>}
      {!todos && !error && <p>Loading…</p>}
      {groups.map(([name, items]) => items.length > 0 && (name === 'Done'
        ? <details className="card" key={name}><summary>Done ({items.length})</summary><ul>{items.map((t) => <TodoRow key={t.id} t={t} tick={tick} remove={remove} />)}</ul></details>
        : <section className="card" key={name}><h2>{name}</h2><ul>{items.map((t) => <TodoRow key={t.id} t={t} tick={tick} remove={remove} />)}</ul></section>))}
    </>
  )
}

// Shown at the top of today's journal
export function DueToday({ uid }) {
  const { todos, tick } = useTodos(uid)
  const due = (todos ?? []).filter((t) => !t.done && t.due && t.due <= toKey(new Date()))
  if (!due.length) return null
  return <section className="card"><h2>Due today</h2><ul>{due.map((t) => <TodoRow key={t.id} t={t} tick={tick} />)}</ul></section>
}
