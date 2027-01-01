import { useState } from 'react'
import { supabase } from './supabase'
import { fetchAll, saveFile } from './db'
import { toKey } from './dates'

const TABLES = [['journal_entries', 'entry_date'], ['journal_settings', 'user_id'], ['books', 'created_at'], ['movies', 'created_at'], ['expenses', 'spent_on'], ['money_settings', 'user_id'], ['notes', 'updated_at'], ['todos', 'created_at']]
// these tables have one row per person or per day, so they have no id column
const NO_ID = ['journal_entries', 'journal_settings', 'money_settings']

export default function More({ uid, pages, go }) {
  const [msg, setMsg] = useState('')
  async function backup() {
    setMsg('Preparing…')
    try {
      const out = {}
      for (const [table, order] of TABLES) {
        if (NO_ID.includes(table)) {
          const rows = []
          for (let from = 0; ; from += 1000) {
            const { data, error } = await supabase.from(table).select('*').eq('user_id', uid).order(order).range(from, from + 999)
            if (error) throw error
            rows.push(...data)
            if (data.length < 1000) break
          }
          out[table] = rows
        } else out[table] = await fetchAll(table, uid, order)
      }
      saveFile(`my-daybook-backup-${toKey(new Date())}.json`, JSON.stringify(out, null, 2), 'application/json')
      setMsg('Backup downloaded.')
    } catch { setMsg('Backup failed. Check your internet and try again.') }
  }
  return (
    <>
      <div className="title-row"><h1>More</h1></div>
      <div className="grid">{pages.map(([id, name]) => <button key={id} className="big" onClick={() => go(id)}>{name}</button>)}</div>
      <section className="card">
        <h2>My data</h2>
        <button onClick={backup}>Download a full backup</button>
        <button onClick={() => supabase.auth.signOut()}>Sign out</button>
        {msg && <p role="status">{msg}</p>}
      </section>
    </>
  )
}
