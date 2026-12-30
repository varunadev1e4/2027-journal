import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'

// One queue for all saves, so an older save can never finish after a newer one
let queue = Promise.resolve()

// Loads one day, saves it shortly after you stop typing, and keeps a
// copy on the device until the server has it (so nothing is lost offline).
export function useEntry(uid, date) {
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading')
  const latest = useRef(null)
  const dirty = useRef(false)
  const timer = useRef()
  const draftKey = `draft:${uid}:${date}`

  const save = useCallback(() => {
    clearTimeout(timer.current)
    if (!dirty.current) return
    dirty.current = false
    const draft = latest.current
    setStatus('saving')
    queue = queue.then(async () => {
      const { error } = await supabase.from('journal_entries').upsert(
        { user_id: uid, entry_date: date, data: draft.data, updated_at: new Date(draft.at).toISOString() },
        { onConflict: 'user_id,entry_date' })
      if (error) { if (latest.current === draft) dirty.current = true; setStatus('offline'); return }
      if (localStorage.getItem(draftKey) === JSON.stringify(draft)) localStorage.removeItem(draftKey)
      if (latest.current === draft) setStatus('saved')
    }).catch(() => setStatus('offline'))
  }, [uid, date, draftKey])

  const load = useCallback(async () => {
    if (dirty.current) return save()
    await queue
    const { data: row, error } = await supabase.from('journal_entries')
      .select('data, updated_at').eq('user_id', uid).eq('entry_date', date).maybeSingle()
    if (dirty.current) return // you started typing while we were loading
    const draft = JSON.parse(localStorage.getItem(draftKey) || 'null')
    if (draft && (!row || draft.at > Date.parse(row.updated_at))) {
      latest.current = draft; dirty.current = true; setData(draft.data); save()
    } else if (error) {
      setStatus('offline')
    } else {
      localStorage.removeItem(draftKey)
      setData(row?.data ?? {}); setStatus('saved')
    }
  }, [uid, date, draftKey, save])

  const set = (field, value) => {
    const next = { ...(latest.current && dirty.current ? latest.current.data : data), [field]: value }
    latest.current = { data: next, at: Date.now() }
    dirty.current = true
    localStorage.setItem(draftKey, JSON.stringify(latest.current))
    setData(next); setStatus('saving')
    clearTimeout(timer.current); timer.current = setTimeout(save, 800)
  }

  useEffect(() => {
    load()
    // Save when you leave; refresh when you come back (you may have typed on another device)
    const onVisible = () => (document.visibilityState === 'visible' ? load() : save())
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', load)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', load)
      save()
    }
  }, [load, save])

  return { data, set, status, retry: load }
}
