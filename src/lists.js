// Lists can be any length. These helpers also read entries saved in the old
// fixed layout (task1..3, grateful1..3, good1..3, breakfast/lunch/dinner).
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

// Old habits were plain names; keeping the name as id keeps old ticks
export const asHabits = (list) => (list || []).filter(Boolean).map((h) => (typeof h === 'string' ? { id: h, name: h } : h))

const old = (data, name) => [1, 2, 3]
  .map((n) => ({ id: name + n, text: data[name + n] || '', done: !!data['done' + n] && name === 'task' }))
  .filter((x) => x.text || x.done)

export const MEALS = ['Breakfast', 'Lunch', 'Dinner']

export function lists(data) {
  const meals = data.meals ?? []
  const base = MEALS.map((label) => {
    const id = label.toLowerCase()
    return meals.find((m) => m.id === id) ?? { id, label, text: data.meals ? '' : data[id] || '' }
  })
  return {
    tasks: data.tasks ?? old(data, 'task'),
    grateful: data.grateful ?? old(data, 'grateful'),
    good: data.good ?? old(data, 'good'),
    meals: [...base, ...meals.filter((m) => !MEALS.some((l) => l.toLowerCase() === m.id))],
  }
}
