// Genre buttons used by Books and Movies.
// Genres are saved as one text, like "Action, Drama".
export const genresOf = (item) => (item.genre || '').split(',').map((g) => g.trim()).filter(Boolean)

export default function Genres({ value, suggested, known, onChange }) {
  const picked = genresOf({ genre: value })
  // genres used before show up as buttons too
  const choices = [...new Set([...suggested, ...known, ...picked])]
  const toggle = (g) => onChange((picked.includes(g) ? picked.filter((x) => x !== g) : [...picked, g]).join(', '))
  function add() {
    const name = window.prompt('New genre')?.replaceAll(',', ' ').trim()
    if (!name) return
    const g = choices.find((c) => c.toLowerCase() === name.toLowerCase()) ?? name
    if (!picked.includes(g)) toggle(g)
  }
  return (
    <>
      <span className="t">Genre (pick one or more)</span>
      <div className="row">
        {choices.map((g) => <button type="button" key={g} className={'chip' + (picked.includes(g) ? ' on' : '')} aria-pressed={picked.includes(g)} onClick={() => toggle(g)}>{g}</button>)}
        <button type="button" className="chip add" onClick={add}>+ New genre</button>
      </div>
    </>
  )
}
