import { useState } from 'react'

const W = 320, H = 130, L = 40, R = 8, T = 10, B = 20

// One measure per chart, one colour. Tap or hover to read a value.
export default function Chart({ points, kind, domain, format }) {
  const [at, setAt] = useState(null)
  const values = points.map((p) => p.value).filter((v) => v != null)
  if (!values.length) return <p className="hint">No data in this period.</p>

  let [lo, hi] = domain || [Math.min(...values), Math.max(...values)]
  if (kind === 'bar') { lo = 0; hi = hi || 1 }
  else if (!domain) { const pad = (hi - lo) * 0.15 || 1; lo -= pad; hi += pad }

  const step = (W - L - R) / points.length
  const x = (i) => L + step * (i + 0.5)
  const y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo))
  const bar = Math.max(2, Math.min(24, step - 2))
  const every = Math.ceil(points.length / 12)
  const line = points.map((p, i) => (p.value == null ? null : `${x(i)},${y(p.value)}`)).filter(Boolean).join(' ')
  const shown = at != null ? points[at] : null

  return (
    <div>
      <div className="readout">{shown ? `${shown.name}: ${shown.value == null ? 'no data' : format(shown.value)}` : 'Tap the chart to see values'}</div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}>
        {[lo, (lo + hi) / 2, hi].map((v, i) => (
          <g key={i}>
            <line className="grid-line" x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
            <text x={L - 5} y={y(v) + 3} textAnchor="end">{format(v)}</text>
          </g>
        ))}
        {kind === 'bar' && points.map((p, i) => {
          if (!p.value) return null
          const top = y(p.value), base = y(0), r = Math.min(4, bar / 2, base - top)
          const left = x(i) - bar / 2
          return <path key={i} className="mark" d={`M${left},${base}V${top + r}Q${left},${top} ${left + r},${top}H${left + bar - r}Q${left + bar},${top} ${left + bar},${top + r}V${base}Z`} />
        })}
        {kind === 'line' && <polyline className="trend" points={line} />}
        {kind === 'line' && points.map((p, i) => p.value != null && (
          <circle key={i} className="mark ring" cx={x(i)} cy={y(p.value)} r={points.length > 14 ? 3 : 4} />
        ))}
        {at != null && <line className="cursor" x1={x(at)} x2={x(at)} y1={T} y2={H - B} />}
        {points.map((p, i) => (
          <g key={i}>
            {i % every === 0 && <text x={x(i)} y={H - 6} textAnchor="middle">{p.axis}</text>}
            <rect x={L + step * i} y="0" width={step} height={H} fill="transparent" onPointerEnter={() => setAt(i)} onClick={() => setAt(i)} />
          </g>
        ))}
      </svg>
    </div>
  )
}
