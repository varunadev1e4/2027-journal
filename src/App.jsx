import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { toKey } from './dates'
import Login from './Login.jsx'
import Day from './Day.jsx'
import History from './History.jsx'
import Habits from './Habits.jsx'
import Reports from './Reports.jsx'
import Books from './Books.jsx'
import Money from './Money.jsx'
import Notes from './Notes.jsx'
import Todos, { DueToday } from './Todos.jsx'
import More from './More.jsx'
import Food from './Food.jsx'
import Movies from './Movies.jsx'
import Install from './Install.jsx'

const ICONS = {
  money: <><path d="M7 5h10M7 9h10M7 5c8 0 8 9 0 9l8 6" /></>,
  todo: <path d="M4 7l2 2 3-4M12 7h8M4 15l2 2 3-4M12 15h8" />,
  notes: <><path d="M6 3h9l4 4v14H6z" /><path d="M9 11h7M9 15h7" /></>,
  movies: <><rect x="3" y="9" width="18" height="12" rx="2" /><path d="M3 9l17-5 1 4M8 7.5l3 1.5M14 6l3 1.5" /></>,
  food: <><path d="M7 3v8M4.5 3v5a2.5 2.5 0 005 0V3M7 11v10M17 3c-4 3-4 10 0 11v7" /></>,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" />,
  day: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></>,
  history: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  reports: <path d="M5 20v-7M12 20V5M19 20v-10" />,
  books: <path d="M12 7c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V6c-3-1-6-1-8 1zM12 7v13" />,
  habits: <><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></>,
}
const TABS = [['day', 'Journal'], ['money', 'Money'], ['todo', 'To-do'], ['notes', 'Notes'], ['history', 'History'], ['reports', 'Reports'], ['books', 'Books'], ['movies', 'Movies'], ['food', 'Food'], ['habits', 'Habits'], ['more', 'More']]
// phones show the first four and "More"; the rest open from the More page
const EXTRA = ['history', 'reports', 'books', 'movies', 'food', 'habits']

export default function App() {
  const [session, setSession] = useState(undefined)
  const [tab, setTab] = useState('day')
  const [date, setDate] = useState(toKey(new Date()))

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) return <main><p>Add your Supabase URL and key (see README), then restart.</p></main>
  if (session === undefined) return <main><p>Loading…</p></main>
  if (!session) return <Login />

  const uid = session.user.id
  return (
    <main>
      <Install />
      <nav aria-label="Main">
        {TABS.map(([id, name]) => (
          <button key={id} className={EXTRA.includes(id) ? 'extra' : id === 'more' ? 'more' : ''}
            aria-current={tab === id ? 'page' : undefined} data-inside={id === 'more' && EXTRA.includes(tab) ? '' : undefined} onClick={() => { setTab(id); window.scrollTo(0, 0) }}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[id]}</svg>
            <span>{name}</span>
          </button>
        ))}
      </nav>
      {tab === 'day' && date === toKey(new Date()) && <DueToday uid={uid} />}
      {tab === 'money' && <Money uid={uid} />}
      {tab === 'todo' && <Todos uid={uid} />}
      {tab === 'notes' && <Notes uid={uid} />}
      {tab === 'food' && <Food uid={uid} open={(d) => { setDate(d); setTab('day') }} />}
      {tab === 'more' && <More uid={uid} pages={TABS.filter(([id]) => EXTRA.includes(id))} go={setTab} />}
      {tab === 'day' && <Day key={date} uid={uid} date={date} setDate={setDate} />}
      {tab === 'history' && <History uid={uid} open={(d) => { setDate(d); setTab('day') }} />}
      {tab === 'reports' && <Reports uid={uid} />}
      {tab === 'books' && <Books uid={uid} />}
      {tab === 'movies' && <Movies uid={uid} />}
      {tab === 'habits' && <Habits uid={uid} />}
    </main>
  )
}
