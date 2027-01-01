import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { fetchAll } from './db'
import { toKey, fromKey } from './dates'
import Genres, { genresOf } from './Genres.jsx'

const SHELVES = [['want', 'To watch'], ['watching', 'Watching'], ['watched', 'Watched']]
const GENRES = ['Action', 'Comedy', 'Drama', 'Thriller', 'Romance', 'Horror', 'Sci-fi', 'Fantasy', 'Crime', 'Family', 'Animation', 'Documentary']
const blank = (status) => ({ title: '', kind: 'Movie', language: '', genre: '', platform: '', status, rating: null, review: '', progress: '', watched: status === 'watched' ? toKey(new Date()) : '' })

export default function Movies({ uid }) {
  const [movies, setMovies] = useState(null)
  const [shelf, setShelf] = useState('want')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => fetchAll('movies', uid, 'created_at').then((d) => { setError(''); setMovies([...d].reverse()) })
    .catch(() => setError('Could not load your movies. Check your internet, and that you ran supabase/movies.sql.')), [uid])
  useEffect(() => { load() }, [load])

  if (editing) return <Editor uid={uid} movie={editing} known={(movies ?? []).flatMap(genresOf)} close={(status) => { setEditing(null); if (status) { setShelf(status); setSearch(''); load() } }} />

  const year = String(new Date().getFullYear())
  const watched = (movies ?? []).filter((m) => m.status === 'watched')
  const thisYear = watched.filter((m) => m.watched?.startsWith(year))
  const rated = watched.filter((m) => m.rating)
  const q = search.trim().toLowerCase()
  // search looks across every list
  const shown = (movies ?? []).filter((m) => (q ? `${m.title} ${m.language} ${m.genre} ${m.platform}`.toLowerCase().includes(q) : m.status === shelf))
  if (!q && shelf === 'watched') shown.sort((a, b) => (b.watched || '').localeCompare(a.watched || ''))

  return (
    <>
      <div className="title-row">
        <h1>Movies</h1>
        <button className="primary" onClick={() => setEditing(blank(shelf))}>Add movie</button>
      </div>
      {error && <><p>{error}</p><button onClick={load}>Try again</button></>}
      {!movies && !error && <p>Loading…</p>}
      {movies && (
        <>
          <div className="facts">
            <p><strong>{thisYear.filter((m) => m.kind === 'Movie').length}</strong> movies in {year}</p>
            <p><strong>{thisYear.filter((m) => m.kind === 'Series').length}</strong> series in {year}</p>
            <p><strong>{rated.length ? (rated.reduce((t, m) => t + m.rating, 0) / rated.length).toFixed(1) : '–'}</strong> average rating</p>
          </div>
          <div className="periods">
            {SHELVES.map(([id, name]) => (
              <button key={id} className={!q && shelf === id ? 'on' : ''} onClick={() => { setShelf(id); setSearch('') }}>
                {name} {movies.filter((m) => m.status === id).length}
              </button>
            ))}
          </div>
          <input type="search" placeholder="Search title, genre, language or app" aria-label="Search movies" value={search} onChange={(e) => setSearch(e.target.value)} />
          {!shown.length && <p className="hint">{q ? 'Nothing matches your search.' : 'Nothing here yet. Tap "Add movie".'}</p>}
          <ul className="list">
            {shown.map((m) => (
              <li key={m.id}>
                <button onClick={() => setEditing(m)}>
                  <div>
                    <strong>{m.title}</strong>
                    <small>{[m.kind, m.genre, m.language, m.platform, m.status === 'watching' && m.progress,
                      m.status === 'watched' && m.watched && fromKey(m.watched).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })].filter(Boolean).join(', ')}</small>
                    {m.rating && <span className="stars" aria-label={`${m.rating} of 5 stars`}>{'★'.repeat(m.rating)}{'☆'.repeat(5 - m.rating)}</span>}
                    {m.review && <small className="clamp">{m.review}</small>}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

function Editor({ uid, movie, known, close }) {
  const [m, setM] = useState(() => Object.fromEntries(Object.entries(movie).map(([k, v]) => [k, v ?? (k === 'rating' ? null : '')])))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const set = (k, v) => setM((x) => ({ ...x, [k]: v }))
  const setStatus = (status) => setM((x) => ({ ...x, status, watched: status === 'watched' && !x.watched ? toKey(new Date()) : x.watched }))

  async function save(e) {
    e.preventDefault()
    if (!m.title.trim()) return setMsg('Add a title first.')
    setBusy(true)
    const row = {
      user_id: uid, title: m.title.trim(), kind: m.kind, language: m.language.trim(), genre: m.genre, platform: m.platform.trim(), status: m.status,
      rating: m.rating, review: m.review, progress: m.progress, watched: m.status === 'watched' ? m.watched || null : null,
    }
    const { error } = movie.id ? await supabase.from('movies').update(row).eq('id', movie.id) : await supabase.from('movies').insert(row)
    setBusy(false)
    if (error) return setMsg('Not saved. Check your internet and try again.')
    close(m.status)
  }
  async function remove() {
    if (!window.confirm(`Delete "${movie.title}"? This cannot be undone.`)) return
    const { error } = await supabase.from('movies').delete().eq('id', movie.id)
    if (error) return setMsg('Not deleted. Try again.')
    close(movie.status)
  }
  const field = (k, label, props = {}) => (
    <label><span>{label}</span><input value={m[k]} onChange={(e) => set(k, e.target.value)} {...props} /></label>
  )

  return (
    <form onSubmit={save} className="card">
      <div className="title-row">
        <h1>{movie.id ? 'Edit' : 'Add'}</h1>
        <button type="button" onClick={() => close()}>Cancel</button>
      </div>
      {field('title', 'Title', { autoFocus: !movie.id })}
      <div className="periods">
        {['Movie', 'Series'].map((k) => <button type="button" key={k} className={m.kind === k ? 'on' : ''} onClick={() => set('kind', k)}>{k}</button>)}
      </div>
      <div className="periods">
        {SHELVES.map(([id, name]) => <button type="button" key={id} className={m.status === id ? 'on' : ''} onClick={() => setStatus(id)}>{name}</button>)}
      </div>
      <Genres value={m.genre} suggested={GENRES} known={known} onChange={(v) => set('genre', v)} />
      <div className="grid">
        {field('language', 'Language')}
        {field('platform', 'Where (Netflix, theatre…)')}
        {m.status === 'watching' && field('progress', 'I am at (S2 E4…)')}
        {m.status === 'watched' && field('watched', 'Watched on', { type: 'date' })}
      </div>
      <span className="t">My rating</span>
      <div className="rate">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} aria-label={`${n} stars`} aria-pressed={m.rating >= n}
            onClick={() => set('rating', m.rating === n ? null : n)}>{m.rating >= n ? '★' : '☆'}</button>
        ))}
      </div>
      <label><span>Review and notes</span><textarea rows="5" value={m.review} onChange={(e) => set('review', e.target.value)} /></label>
      <button className="primary" disabled={busy}>Save</button>
      {movie.id && <button type="button" className="danger" onClick={remove}>Delete</button>}
      {msg && <p>{msg}</p>}
    </form>
  )
}
