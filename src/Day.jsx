import { useEffect, useState } from 'react'
import { useEntry } from './useEntry'
import { loadHabitsOrCopy } from './habits'
import { lists, newId } from './lists'
import List from './List.jsx'
import { addDays, fromKey } from './dates'

export default function Day({ uid, date, setDate }) {
  const { data, set, status, retry } = useEntry(uid, date)
  const [habits, setHabits] = useState(null)
  useEffect(() => { loadHabitsOrCopy(uid).then(setHabits).catch(() => {}) }, [uid])

  const text = (field, label, props = {}) => (
    <label><span>{label}</span><input value={data[field] ?? ''} onChange={(e) => set(field, e.target.value)} {...props} /></label>
  )
  const num = (field, label) => text(field, label, { type: 'number', min: 0, inputMode: 'decimal' })
  const area = (field, label, rows = 2) => (
    <label><span>{label}</span><textarea rows={rows} value={data[field] ?? ''} onChange={(e) => set(field, e.target.value)} /></label>
  )

  const L = data ? lists(data) : null
  const water = Number(data?.water ?? 0)
  const meal = (id, patch) => set('meals', L.meals.map((m) => (m.id === id ? { ...m, ...patch } : m)))

  return (
    <>
      <header>
        <button aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}>‹</button>
        <div>
          <strong>{fromKey(date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</strong>
          <small>{{ loading: 'Loading…', saving: 'Saving…', saved: 'Saved ✓', offline: 'Not saved online yet' }[status]}</small>
        </div>
        <button aria-label="Next day" onClick={() => setDate(addDays(date, 1))}>›</button>
      </header>
      {status === 'offline' && <button onClick={retry}>Try again</button>}
      {data && (
        <>
          <section className="card">
            <h2>Check-in</h2>
            <span className="t">Mood (1 = bad, 5 = great)</span>
            <div className="row">{[1, 2, 3, 4, 5].map((n) => (
              <button key={n} className={'dot' + (data.mood === n ? ' on' : '')} onClick={() => set('mood', n)}>{n}</button>
            ))}</div>
            <span className="t">Water (glasses)</span>
            <div className="row task">
              <button aria-label="One glass less" onClick={() => set('water', Math.max(0, water - 1))}>−</button>
              <input type="number" min="0" inputMode="numeric" aria-label="Glasses of water" value={data.water ?? ''} onChange={(e) => set('water', e.target.value === '' ? '' : Number(e.target.value))} />
              <button aria-label="One glass more" onClick={() => set('water', water + 1)}>+</button>
            </div>
            <div className="grid">
              {text('weight', 'Weight (kg)', { type: 'number', min: 0, step: 'any', inputMode: 'decimal' })}
              {text('wake', 'Wake up', { type: 'time' })}
              {num('sleep', 'Sleep (hours)')}
              {num('exercise', 'Exercise (min)')}
              {num('screen', 'Screen time (hours)')}
              {num('spent', 'Money spent (₹)')}
            </div>
            <span className="t">Meals</span>
            {L.meals.map((m, i) => (
              <div className="row task" key={m.id}>
                {i < 3 ? <b className="meal">{m.label}</b>
                  : <input className="meal" aria-label="Meal name" value={m.label} onChange={(e) => meal(m.id, { label: e.target.value })} />}
                <input aria-label={m.label || 'Meal'} value={m.text} onChange={(e) => meal(m.id, { text: e.target.value })} />
                {i > 2 && <button aria-label="Remove meal" onClick={() => set('meals', L.meals.filter((x) => x.id !== m.id))}>×</button>}
              </div>
            ))}
            <button className="add" onClick={() => set('meals', [...L.meals, { id: newId(), label: 'Snack', text: '' }])}>+ Add meal or snack</button>
          </section>
          <section className="card">
            <h2>Morning</h2>
            <List title="I am grateful for" addText="Add more" items={L.grateful} onChange={(v) => set('grateful', v)} />
            <List title="My tasks" addText="Add task" checkable items={L.tasks} onChange={(v) => set('tasks', v)} />
            {area('feelGood', 'Today I will feel good if…')}
          </section>
          <section className="card">
            <h2>My day</h2>
            {area('day', 'Thoughts, events, feelings', 8)}
          </section>
          <section className="card">
            <h2>Night</h2>
            <List title="Good things today" addText="Add more" items={L.good} onChange={(v) => set('good', v)} />
            {area('learned', 'What I learned')}
            {area('better', 'Tomorrow I will do better at')}
          </section>
          <section className="card">
            <h2>My habits today</h2>
            {!habits && <p className="hint">Habits are loading. Check your internet if they do not show.</p>}
            {habits?.map((h) => (
              <label className="check" key={h.id}>
                <input type="checkbox" checked={!!data.habits?.[h.id]} onChange={(e) => set('habits', { ...data.habits, [h.id]: e.target.checked })} />
                <span>{h.name}</span>
              </label>
            ))}
            <span className="t">Day score: {data.score ?? '–'} / 10</span>
            <input type="range" min="1" max="10" aria-label="Day score" value={data.score ?? 5} onChange={(e) => set('score', Number(e.target.value))} />
          </section>
        </>
      )}
    </>
  )
}
