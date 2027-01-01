import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { toKey } from './dates'
import Genres, { genresOf } from './Genres.jsx'

const SHELVES = [['reading', 'Reading'], ['want', 'To read'], ['finished', 'Finished']]
const SPINES = ['#3D4BD8', '#232B5C', '#C2553F', '#1F7A6D', '#8A4F9E', '#A86A12']
const GENRES = ['Fiction', 'Non-fiction', 'Self-help', 'Biography', 'History', 'Mythology', 'Mystery', 'Fantasy', 'Sci-fi', 'Romance', 'Business', 'Poetry']
const blank = (status) => ({ title: '', author: '', genre: '', status, rating: null, review: '', pages: '', current_page: '', started: '', finished: '' })
const int = (v) => (v === '' || v == null ? null : Math.max(0, Math.round(Number(v))))
const colour = (title) => SPINES[[...title].reduce((n, c) => n + c.charCodeAt(0), 0) % SPINES.length]

export default function Books({ uid }) {
  const [books, setBooks] = useState(null)
  const [shelf, setShelf] = useState('reading')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const all = []
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from('books').select('*').eq('user_id', uid).order('created_at', { ascending: false }).range(from, from + 999)
      if (error) return setError('Could not load your books. Check your internet, and that you ran supabase/books.sql.')
      all.push(...data)
      if (data.length < 1000) break
    }
    setError(''); setBooks(all)
  }, [uid])
  useEffect(() => { load() }, [load])

  if (editing) return <Editor uid={uid} book={editing} known={(books ?? []).flatMap(genresOf)} close={(status) => { setEditing(null); if (status) { setShelf(status); setSearch(''); load() } }} />

  const year = String(new Date().getFullYear())
  const finished = (books ?? []).filter((b) => b.status === 'finished')
  const thisYear = finished.filter((b) => b.finished?.startsWith(year))
  const rated = finished.filter((b) => b.rating)
  const q = search.trim().toLowerCase()
  // search looks across every shelf
  const shown = (books ?? []).filter((b) => (q ? `${b.title} ${b.author} ${b.genre}`.toLowerCase().includes(q) : b.status === shelf))

  return (
    <>
      <div className="title-row">
        <h1>Books</h1>
        <button className="primary" onClick={() => setEditing(blank(shelf))}>Add book</button>
      </div>
      {error && <><p>{error}</p><button onClick={load}>Try again</button></>}
      {!books && !error && <p>Loading…</p>}
      {books && (
        <>
          <section className="bookcase">
            <div className="spines">
              {finished.map((b) => (
                <button key={b.id} className="spine" title={b.title} aria-label={`Open ${b.title}`} onClick={() => setEditing(b)}
                  style={{ background: colour(b.title), width: Math.min(46, Math.max(24, (b.pages || 250) / 12)), height: 108 + (b.title.length * 7) % 34 }}>
                  <span>{b.title}</span>
                </button>
              ))}
              {!finished.length && <p>Your shelf is empty. Finish a book and it will stand here.</p>}
            </div>
          </section>
          <div className="facts">
            <p><strong>{thisYear.length}</strong> finished in {year}</p>
            <p><strong>{thisYear.reduce((t, b) => t + (b.pages || 0), 0).toLocaleString('en-IN')}</strong> pages in {year}</p>
            <p><strong>{rated.length ? (rated.reduce((t, b) => t + b.rating, 0) / rated.length).toFixed(1) : '–'}</strong> average rating</p>
          </div>

          <div className="periods">
            {SHELVES.map(([id, name]) => (
              <button key={id} className={!q && shelf === id ? 'on' : ''} onClick={() => { setShelf(id); setSearch('') }}>
                {name} {books.filter((b) => b.status === id).length}
              </button>
            ))}
          </div>
          <input type="search" placeholder="Search title, author or genre" aria-label="Search books" value={search} onChange={(e) => setSearch(e.target.value)} />

          {!shown.length && <p className="hint">{q ? 'No book matches your search.' : 'No books here yet. Tap "Add book".'}</p>}
          <ul className="books">
            {shown.map((b) => (
              <li key={b.id}>
                <button onClick={() => setEditing(b)}>
                  <i style={{ background: colour(b.title) }} />
                  <div>
                    <strong>{b.title}</strong>
                    {b.author && <small>{b.author}</small>}
                    {b.genre && <small>{b.genre}</small>}
                    {b.rating && <span className="stars" aria-label={`${b.rating} of 5 stars`}>{'★'.repeat(b.rating)}{'☆'.repeat(5 - b.rating)}</span>}
                    {b.status === 'reading' && b.pages > 0 && (
                      <>
                        <span className="track"><span style={{ width: Math.min(100, ((b.current_page || 0) / b.pages) * 100) + '%' }} /></span>
                        <small>Page {b.current_page || 0} of {b.pages}</small>
                      </>
                    )}
                    {b.review && <em>{b.review}</em>}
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

function Editor({ uid, book, known, close }) {
  const [b, setB] = useState(() => Object.fromEntries(Object.entries(book).map(([k, v]) => [k, v ?? (k === 'rating' ? null : '')])))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const set = (k, v) => setB((x) => ({ ...x, [k]: v }))

  function setStatus(status) {
    const today = toKey(new Date())
    setB((x) => ({ ...x, status,
      started: status === 'reading' && !x.started ? today : x.started,
      finished: status === 'finished' && !x.finished ? today : x.finished }))
  }

  async function save(e) {
    e.preventDefault()
    if (!b.title.trim()) return setMsg('Add a title first.')
    setBusy(true)
    const row = {
      user_id: uid, title: b.title.trim(), author: b.author.trim(), genre: b.genre, status: b.status, rating: b.rating, review: b.review,
      pages: int(b.pages), current_page: int(b.current_page), started: b.started || null, finished: b.finished || null,
    }
    const { error } = book.id
      ? await supabase.from('books').update(row).eq('id', book.id)
      : await supabase.from('books').insert(row)
    setBusy(false)
    if (error) return setMsg('Not saved. Check your internet and try again.')
    close(b.status)
  }

  async function remove() {
    if (!window.confirm(`Delete "${book.title}"? This cannot be undone.`)) return
    const { error } = await supabase.from('books').delete().eq('id', book.id)
    if (error) return setMsg('Not deleted. Try again.')
    close(book.status)
  }

  const field = (k, label, props = {}) => (
    <label><span>{label}</span><input value={b[k]} onChange={(e) => set(k, e.target.value)} {...props} /></label>
  )

  return (
    <form onSubmit={save} className="card">
      <div className="title-row">
        <h1>{book.id ? 'Edit book' : 'Add book'}</h1>
        <button type="button" onClick={() => close()}>Cancel</button>
      </div>
      {field('title', 'Title', { autoFocus: !book.id })}
      {field('author', 'Author')}
      <Genres value={b.genre} suggested={GENRES} known={known} onChange={(v) => set('genre', v)} />
      <div className="periods">
        {SHELVES.map(([id, name]) => <button type="button" key={id} className={b.status === id ? 'on' : ''} onClick={() => setStatus(id)}>{name}</button>)}
      </div>
      <div className="grid">
        {field('pages', 'Total pages', { type: 'number', min: 0 })}
        {b.status === 'reading' && field('current_page', 'I am on page', { type: 'number', min: 0 })}
        {b.status !== 'want' && field('started', 'Started on', { type: 'date' })}
        {b.status === 'finished' && field('finished', 'Finished on', { type: 'date' })}
      </div>
      <span className="t">My rating</span>
      <div className="rate">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} aria-label={`${n} stars`} aria-pressed={b.rating >= n}
            onClick={() => set('rating', b.rating === n ? null : n)}>{b.rating >= n ? '★' : '☆'}</button>
        ))}
      </div>
      <label><span>Review and notes</span><textarea rows="6" value={b.review} onChange={(e) => set('review', e.target.value)} /></label>
      <button className="primary" disabled={busy}>Save book</button>
      {book.id && <button type="button" className="danger" onClick={remove}>Delete book</button>}
      {msg && <p>{msg}</p>}
    </form>
  )
}
