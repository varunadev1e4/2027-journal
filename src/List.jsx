import { newId } from './lists'

export default function List({ title, items, onChange, checkable, addText }) {
  const rows = items.length ? items : [{ id: 'first', text: '' }]
  const change = (id, patch) => onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const add = () => onChange([...rows, { id: newId(), text: '' }])
  return (
    <>
      <span className="t">{title}</span>
      {rows.map((r, i) => (
        <div className="row task" key={r.id}>
          {checkable && <input type="checkbox" aria-label={`${title} ${i + 1} done`} checked={!!r.done} onChange={(e) => change(r.id, { done: e.target.checked })} />}
          <input aria-label={`${title} ${i + 1}`} value={r.text} onChange={(e) => change(r.id, { text: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && add()} autoFocus={i > 0 && i === rows.length - 1 && !r.text} />
          {rows.length > 1 && <button aria-label={`Remove ${title} ${i + 1}`} onClick={() => onChange(rows.filter((x) => x.id !== r.id))}>×</button>}
        </div>
      ))}
      <button className="add" onClick={add}>+ {addText}</button>
    </>
  )
}
