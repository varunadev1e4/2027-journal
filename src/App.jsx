import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { toKey } from './dates'
import Login from './Login.jsx'
import Day from './Day.jsx'
import History from './History.jsx'
import Habits from './Habits.jsx'
import Reports from './Reports.jsx'
import Install from './Install.jsx'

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
      <nav>
        {[['day', 'Journal'], ['history', 'History'], ['reports', 'Reports'], ['habits', 'Habits']].map(([id, name]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{name}</button>
        ))}
      </nav>
      {tab === 'day' && <Day key={date} uid={uid} date={date} setDate={setDate} />}
      {tab === 'history' && <History uid={uid} open={(d) => { setDate(d); setTab('day') }} />}
      {tab === 'reports' && <Reports uid={uid} />}
      {tab === 'habits' && <Habits uid={uid} />}
    </main>
  )
}
