import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { fetchAll } from './db'

export default function Notes({ uid }) {
  const [notes, setNotes] = useState(null)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => fetchAll('notes', uid, 'updated_at').then((d) => { setError(''); setNotes([...d].reverse()) })
    .catch(() => setError('Could not load. Check your internet, and that you ran supabase/update-2.sql.')), [uid])
  useEffect(() => { load() }, [load])

  if (open) return <Editor uid={uid} note={open} close={() => { setOpen(null); load() }} />
  const q = search.trim().toLowerCase()
  const shown = (notes ?? []).filter((n) => `${n.title} ${n.body}`.toLowerCase().includes(q)).sort((a, b) => b.pinned - a.pinned)

  return (
    <>
      <div className="title-row"><h1>Notes</h1><button className="primary" onClick={() => setOpen({ title: '', body: '', pinned: false })}>New note</button></div>
      <input type="search" aria-label="Search notes" placeholder="Search notes" value={search} onChange={(e) => setSearch(e.target.value)} />
      {error && <p>{error}</p>}
      {!notes && !error && <p>Loading…</p>}
      {notes && !shown.length && <p className="hint">{q ? 'No note matches your search.' : 'No notes yet. Tap "New note".'}</p>}
      <ul className="list">
        {shown.map((n) => (
          <li key={n.id}><button onClick={() => setOpen(n)}>
            <div><strong>{n.pinned ? '📌 ' : ''}{n.title || 'Untitled'}</strong><small className="clamp">{n.body}</small></div>
          </button></li>
        ))}
      </ul>
    </>
  )
}

function Editor({ uid, note, close }) {
  // a copy stays on this device until you save, so switching tabs loses nothing
  const key = `note:${uid}:${note.id || 'new'}`
  const [n, setN] = useState(() => JSON.parse(localStorage.getItem(key) || 'null') || note)
  const [msg, setMsg] = useState(() => (localStorage.getItem(key) ? 'Your unsaved text is restored.' : ''))
  const [busy, setBusy] = useState(false)
  const set = (k, v) => { const next = { ...n, [k]: v }; setN(next); localStorage.setItem(key, JSON.stringify(next)) }
  const done = () => { localStorage.removeItem(key); close() }

  async function save() {
    setBusy(true)
    const row = { user_id: uid, title: n.title, body: n.body, pinned: n.pinned, updated_at: new Date().toISOString() }
    const { error } = note.id ? await supabase.from('notes').update(row).eq('id', note.id) : await supabase.from('notes').insert(row)
    setBusy(false)
    if (error) return setMsg('Not saved. Check your internet and try again.')
    done()
  }
  async function remove() {
    if (!window.confirm('Delete this note? This cannot be undone.')) return
    const { error } = await supabase.from('notes').delete().eq('id', note.id)
    if (error) return setMsg('Not deleted. Try again.')
    done()
  }

  return (
    <section className="card">
      <input aria-label="Title" placeholder="Title" value={n.title} onChange={(e) => set('title', e.target.value)} />
      <textarea aria-label="Note" rows="14" placeholder="Write here" value={n.body} onChange={(e) => set('body', e.target.value)} />
      <label className="check"><input type="checkbox" checked={n.pinned} onChange={(e) => set('pinned', e.target.checked)} /><span>Keep on top</span></label>
      <button className="primary" disabled={busy} onClick={save}>Save note</button>
      <div className="row">
        <button onClick={() => { if (!localStorage.getItem(key) || window.confirm('Leave without saving your changes?')) done() }}>Back</button>
        {note.id && <button className="danger" onClick={remove}>Delete note</button>}
      </div>
      {msg && <p role="status">{msg}</p>}
    </section>
  )
}
