import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { loadHabits } from './habits'
import { newId } from './lists'
import { toKey } from './dates'

export default function Habits({ uid }) {
  const [habits, setHabits] = useState(null)
  const [msg, setMsg] = useState('')
  useEffect(() => { loadHabits(uid).then(setHabits).catch(() => setMsg('Could not load. Check your internet.')) }, [uid])

  const update = (list) => { setHabits(list); setMsg('Not saved yet') }
  async function save() {
    const list = habits.map((h) => ({ ...h, name: h.name.trim() })).filter((h) => h.name)
    const { error } = await supabase.from('journal_settings').upsert({ user_id: uid, habits: list })
    if (error) return setMsg('Not saved. Try again.')
    localStorage.setItem(`habits:${uid}`, JSON.stringify(list))
    setHabits(list); setMsg('Saved')
  }

  return (
    <section className="card">
      <h2>My habits {habits && `(${habits.length})`}</h2>
      {habits?.map((h, i) => (
        <div className="row task" key={h.id}>
          <input value={h.name} placeholder="Habit name" aria-label={`Habit ${i + 1}`} autoFocus={!h.name}
            onChange={(e) => update(habits.map((x) => (x.id === h.id ? { ...x, name: e.target.value } : x)))} />
          <button aria-label={`Remove habit ${i + 1}`} onClick={() => {
            if (!h.name || window.confirm(`Remove "${h.name}"? It will not show in reports after you save.`)) update(habits.filter((x) => x.id !== h.id))
          }}>×</button>
        </div>
      ))}
      {habits && <button className="add" onClick={() => update([...habits, { id: newId(), name: '', since: toKey(new Date()) }])}>+ Add habit</button>}
      {habits && <button className="primary" onClick={save}>Save habits</button>}
      {msg && <p>{msg}</p>}
      <button onClick={() => supabase.auth.signOut()}>Sign out</button>
    </section>
  )
}
