import { supabase } from './supabase'
import { asHabits } from './lists'

const DEFAULTS = ['Wake up early', 'Exercise', 'Read', 'No sugar', 'Journal']

export async function loadHabits(uid) {
  const { data, error } = await supabase.from('journal_settings').select('habits').eq('user_id', uid).maybeSingle()
  if (error) throw error
  return asHabits(data ? data.habits : DEFAULTS) // an empty list stays empty
}

// For the journal screen: use the copy on this device if there is no internet
export async function loadHabitsOrCopy(uid) {
  try {
    const habits = await loadHabits(uid)
    localStorage.setItem(`habits:${uid}`, JSON.stringify(habits))
    return habits
  } catch (e) {
    const copy = localStorage.getItem(`habits:${uid}`)
    if (copy) return JSON.parse(copy)
    throw e
  }
}
