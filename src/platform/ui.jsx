/* eslint-disable react-refresh/only-export-components */
import { useId, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, OctagonAlert, Wrench, Lock, PauseCircle } from 'lucide-react'
import { STATUS_META } from './engine'

/* ───────────── tons de status (sempre ícone + rótulo) ───────────── */

export const TONE = {
  good: { color: 'var(--st-good)', icon: CheckCircle2 },
  warning: { color: 'var(--st-warning)', icon: AlertTriangle },
  serious: { color: 'var(--st-serious)', icon: OctagonAlert },
  critical: { color: 'var(--st-critical)', icon: OctagonAlert },
  neutral: { color: 'var(--st-neutral)', icon: Info },
}

const STATUS_ICON = { operando: CheckCircle2, ocioso: PauseCircle, manutencao: Wrench, alerta: OctagonAlert, bloqueado: Lock }

export function StatusPill({ status, size = 'md' }) {
  const meta = STATUS_META[status]
  const tone = TONE[meta.tone]
  const Icon = STATUS_ICON[status]
  return (
    <span
      className="p-chip"
      style={{
        color: 'var(--p-text0)',
        borderColor: `color-mix(in srgb, ${tone.color} 45%, transparent)`,
        background: `color-mix(in srgb, ${tone.color} 16%, rgba(10,12,11,0.82))`,
        backdropFilter: 'blur(6px)',
        height: size === 'sm' ? 20 : 22,
        fontSize: size === 'sm' ? 10.5 : 11,
      }}
    >
      <Icon size={size === 'sm' ? 11 : 12} color={tone.color} aria-hidden="true" />
      {meta.label}
    </span>
  )
}

export function ToneTag({ tone, children }) {
  const t = TONE[tone] || TONE.neutral
  const Icon = t.icon
  return (
    <span className="inline-flex items-center gap-1.5" style={{ fontSize: 11.5, color: 'var(--p-text1)' }}>
      <Icon size={13} color={t.color} aria-hidden="true" />
      {children}
    </span>
  )
}

/* ───────────── painel ───────────── */

export function Panel({ title, icon: Icon, action, children, className = '', pad = true, style }) {
  return (
    <section className={`p-panel flex flex-col min-w-0 ${className}`} style={style}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            {Icon && <Icon size={14} color="var(--p-text2)" aria-hidden="true" />}
            <h2 className="p-label truncate" style={{ color: 'var(--p-text1)' }}>{title}</h2>
          </div>
          {action}
        </header>
      )}
      <div className={pad ? 'px-5 pb-5 pt-1 flex-1 min-h-0' : 'flex-1 min-h-0'}>{children}</div>
    </section>
  )
}

/* ───────────── número-herói ───────────── */

export function Stat({ label, value, unit, delta, deltaGood = true, sub, spark, sparkColor = 'var(--viz-1)', big }) {
  const up = delta != null && delta >= 0
  const good = delta == null ? null : up === deltaGood
  const len = String(value).length
  const fs = big ? 44 : len > 11 ? 24 : len > 9 ? 28 : 34
  return (
    <div className="p-panel px-5 py-4 flex flex-col gap-2 min-w-0 relative overflow-hidden">
      <span className="p-label">{label}</span>
      <div className="flex items-baseline gap-1.5 min-w-0">
        <span className="p-num truncate" style={{ fontSize: fs, lineHeight: 1, color: 'var(--p-text0)' }}>{value}</span>
        {unit && <span style={{ fontSize: 14, color: 'var(--p-text2)' }}>{unit}</span>}
      </div>
      <div className="flex items-center justify-between gap-2 min-h-[18px]">
        <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--p-text2)' }}>
          {delta != null && (
            <span style={{ color: good ? 'var(--st-good)' : 'var(--st-serious)', fontWeight: 600 }}>
              {up ? '▲' : '▼'} {Math.abs(delta).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
            </span>
          )}
          {sub && <span className="truncate">{sub}</span>}
        </div>
        {spark && <Sparkline data={spark} color={sparkColor} w={84} h={24} />}
      </div>
    </div>
  )
}

/* ───────────── sparkline (decorativa, sem eixo) ───────────── */

export function Sparkline({ data, color = 'var(--viz-1)', w = 100, h = 28, fill = true, fluid = false }) {
  const id = useId().replace(/:/g, '')
  const { line, area } = useMemo(() => {
    const min = Math.min(...data)
    const max = Math.max(...data)
    const span = max - min || 1
    const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 2 - ((v - min) / span) * (h - 4)])
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('')
    return { line, area: `${line}L${w},${h}L0,${h}Z` }
  }, [data, w, h])
  return (
    <svg width={fluid ? '100%' : w} height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" style={{ overflow: 'visible', flexShrink: 0, display: 'block' }}>
      <defs>
        <linearGradient id={`sg${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#sg${id})`} />}
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

/* ───────────── tooltip ───────────── */

function Tip({ x, y, children, w = 0 }) {
  return (
    <div
      role="status"
      className="absolute pointer-events-none z-20 p-in"
      style={{
        left: x,
        top: y,
        transform: `translate(${x > w * 0.65 ? 'calc(-100% - 12px)' : '12px'}, -50%)`,
        background: 'rgba(16,18,17,0.96)',
        border: '1px solid var(--p-line2)',
        borderRadius: 10,
        padding: '8px 10px',
        fontSize: 12,
        color: 'var(--p-text0)',
        whiteSpace: 'nowrap',
        boxShadow: '0 12px 32px rgba(0,0,0,0.5)',
      }}
    >
      {children}
    </div>
  )
}

/* ───────────── gráfico de área com crosshair ───────────── */

export function AreaChart({ data, labels, height = 200, color = 'var(--viz-1)', format = (v) => v, band, yTicks = 4, highlightLast }) {
  const id = useId().replace(/:/g, '')
  const [hover, setHover] = useState(null)
  const W = 640
  const H = height
  const pad = { l: 44, r: 12, t: 12, b: 24 }
  const all = band ? [...data.filter((v) => v != null), ...band.flatMap((b) => (b ? [b.lo, b.hi] : []))] : data.filter((v) => v != null)
  const max = Math.max(...all) * 1.08
  const min = 0
  const n = data.length
  const x = (i) => pad.l + (i / (n - 1)) * (W - pad.l - pad.r)
  const y = (v) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b)

  const segs = []
  let cur = []
  data.forEach((v, i) => {
    if (v == null) { if (cur.length) segs.push(cur); cur = [] } else cur.push([x(i), y(v)])
  })
  if (cur.length) segs.push(cur)
  const line = segs.map((s) => s.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('')).join('')
  const first = segs[0] || []
  const area = first.length ? `${first.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('')}L${first[first.length - 1][0]},${y(0)}L${first[0][0]},${y(0)}Z` : ''

  let bandPath = ''
  let bandLine = ''
  if (band) {
    const pts = band.map((b, i) => (b ? { i, ...b } : null)).filter(Boolean)
    if (pts.length) {
      bandPath = `${pts.map((p, k) => `${k ? 'L' : 'M'}${x(p.i)},${y(p.hi)}`).join('')}${pts.slice().reverse().map((p) => `L${x(p.i)},${y(p.lo)}`).join('')}Z`
      bandLine = pts.map((p, k) => `${k ? 'L' : 'M'}${x(p.i)},${y(p.mid)}`).join('')
    }
  }

  const ticks = Array.from({ length: yTicks + 1 }, (_, i) => (max / yTicks) * i)

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1))
    if (i < 0 || i >= n) return setHover(null)
    setHover({ i, px: (x(i) / W) * r.width, py: e.clientY - r.top, w: r.width })
  }

  const hv = hover ? (data[hover.i] ?? band?.[hover.i]?.mid) : null
  const hb = hover ? band?.[hover.i] : null

  return (
    <div className="relative w-full" style={{ height }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        width="100%"
        height={H}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label="Gráfico de área"
        style={{ display: 'block', cursor: 'crosshair' }}
      >
        <defs>
          <linearGradient id={`ag${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.3" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((tv, i) => (
          <g key={i}>
            <line x1={pad.l} x2={W - pad.r} y1={y(tv)} y2={y(tv)} stroke="rgba(255,255,255,0.05)" vectorEffect="non-scaling-stroke" />
            <text x={pad.l - 8} y={y(tv) + 3} textAnchor="end" fontSize="10" fill="var(--p-text3)" fontFamily="Space Mono">{format(tv, true)}</text>
          </g>
        ))}
        {labels.map((l, i) => (l ? (
          <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--p-text3)" fontFamily="Space Mono">{l}</text>
        ) : null))}
        {bandPath && <path d={bandPath} fill={color} opacity="0.12" />}
        {bandLine && <path d={bandLine} fill="none" stroke={color} strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />}
        {area && <path d={area} fill={`url(#ag${id})`} />}
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {highlightLast && first.length > 0 && (
          <circle cx={first[first.length - 1][0]} cy={first[first.length - 1][1]} r="4" fill={color} stroke="var(--p-panel)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        )}
        {hover && (
          <line x1={x(hover.i)} x2={x(hover.i)} y1={pad.t} y2={H - pad.b} stroke="var(--p-text2)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      {hover && hv != null && (
        <>
          <span
            className="absolute pointer-events-none"
            style={{ left: hover.px - 5, top: (y(hv) / H) * height - 5, width: 10, height: 10, borderRadius: 99, background: color, border: '2px solid var(--p-panel)' }}
          />
          <Tip x={hover.px} y={(y(hv) / H) * height} w={hover.w}>
            <div className="p-label" style={{ fontSize: 9, marginBottom: 3 }}>{labels[hover.i] || `#${hover.i + 1}`}{hb ? ' · projeção' : ''}</div>
            <div className="p-num" style={{ fontSize: 18 }}>{format(hv)}</div>
            {hb && <div style={{ color: 'var(--p-text2)', fontSize: 11 }}>faixa {format(hb.lo)} – {format(hb.hi)}</div>}
          </Tip>
        </>
      )}
    </div>
  )
}

/* ───────────── barras com tooltip ───────────── */

export function BarChart({ items, height = 180, format = (v) => v, color = 'var(--viz-1)', highlight }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(...items.map((d) => d.value)) * 1.1 || 1
  return (
    <div className="relative w-full" style={{ height }}>
      <div className="absolute inset-0 flex items-end gap-[3px]" onMouseLeave={() => setHover(null)}>
        {items.map((d, i) => {
          const h = (d.value / max) * (height - 22)
          const isHl = highlight != null ? highlight(d, i) : false
          return (
            <div
              key={i}
              className="flex-1 h-full flex flex-col justify-end items-center relative"
              onMouseEnter={(e) => {
                const r = e.currentTarget.parentElement.getBoundingClientRect()
                const c = e.currentTarget.getBoundingClientRect()
                setHover({ i, x: c.left - r.left + c.width / 2, y: height - h - 22, w: r.width })
              }}
            >
              <div
                style={{
                  width: '100%',
                  maxWidth: 26,
                  height: Math.max(d.value > 0 ? 2 : 0, h),
                  background: d.color || color,
                  opacity: hover && hover.i !== i ? 0.45 : isHl ? 1 : 0.85,
                  borderRadius: '4px 4px 0 0',
                  transition: 'height .5s ease, opacity .15s ease',
                }}
              />
              <span className="p-mono" style={{ fontSize: 9, color: 'var(--p-text3)', height: 18, lineHeight: '18px', marginTop: 4, whiteSpace: 'nowrap' }}>{d.short ?? ''}</span>
            </div>
          )
        })}
      </div>
      {hover && (
        <Tip x={hover.x} y={Math.max(20, hover.y)} w={hover.w}>
          <div className="p-label" style={{ fontSize: 9, marginBottom: 3 }}>{items[hover.i].label}</div>
          <div className="p-num" style={{ fontSize: 18 }}>{format(items[hover.i].value)}</div>
          {items[hover.i].note && <div style={{ color: 'var(--p-text2)', fontSize: 11 }}>{items[hover.i].note}</div>}
        </Tip>
      )}
    </div>
  )
}

/* ───────────── barras horizontais (ranking) ───────────── */

export function HBar({ label, value, max, color = 'var(--viz-1)', right, sub }) {
  return (
    <div className="flex flex-col gap-1.5 py-1.5">
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className="truncate" style={{ color: 'var(--p-text1)' }}>{label}{sub && <span style={{ color: 'var(--p-text3)' }}> · {sub}</span>}</span>
        <span className="p-num" style={{ fontSize: 15, color: 'var(--p-text0)' }}>{right}</span>
      </div>
      <div style={{ height: 6, borderRadius: 4, background: 'rgba(255,255,255,0.05)' }}>
        <div style={{ height: 6, width: `${Math.max(1.5, (value / max) * 100)}%`, background: color, borderRadius: 4, transition: 'width .7s ease' }} />
      </div>
    </div>
  )
}

/* ───────────── medidor linear ───────────── */

export function Meter({ value, max = 100, tone, color, height = 6 }) {
  const c = color || (tone ? TONE[tone].color : 'var(--viz-1)')
  return (
    <div style={{ height, borderRadius: height, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
      <div style={{ height, width: `${Math.min(100, (value / max) * 100)}%`, background: c, borderRadius: height, transition: 'width .6s ease' }} />
    </div>
  )
}

/* ───────────── gauge circular (estilo painel de instrumentos) ───────────── */

export function Ring({ value, max = 100, size = 120, stroke = 8, color = 'var(--viz-1)', label, display, unit, arc = 270 }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const len = (arc / 360) * c
  const pct = Math.max(0, Math.min(1, value / max))
  const rot = 90 + (360 - arc) / 2
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: `rotate(${rot}deg)` }} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} strokeDasharray={`${len} ${c}`} strokeLinecap="round" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${len * pct} ${c}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray .8s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="p-num" style={{ fontSize: size * 0.24, lineHeight: 1 }}>{display ?? Math.round(value)}<span style={{ fontSize: size * 0.11, color: 'var(--p-text2)', marginLeft: 2 }}>{unit}</span></span>
        {label && <span className="p-label" style={{ fontSize: 9, marginTop: 4 }}>{label}</span>}
      </div>
    </div>
  )
}

/* ───────────── donut com legenda ───────────── */

export function Donut({ items, size = 150, stroke = 16, center, format = (v) => v }) {
  const [hover, setHover] = useState(null)
  const total = items.reduce((a, d) => a + d.value, 0) || 1
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const gap = 3
  const offsets = items.reduce((arr, d, i) => [...arr, i ? arr[i - 1] + (items[i - 1].value / total) * c : 0], [])
  return (
    <div className="flex items-center gap-5 flex-wrap">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }} role="img" aria-label="Distribuição">
          {items.map((d, i) => {
            const len = (d.value / total) * c
            return (
              <circle
                key={i}
                cx={size / 2} cy={size / 2} r={r} fill="none"
                stroke={d.color} strokeWidth={hover === i ? stroke + 4 : stroke}
                strokeDasharray={`${Math.max(0, len - gap)} ${c}`} strokeDashoffset={-offsets[i]}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                style={{ transition: 'stroke-width .15s ease', cursor: 'pointer' }}
              />
            )
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          {hover != null ? (
            <>
              <span className="p-num" style={{ fontSize: 20 }}>{format(items[hover].value)}</span>
              <span className="p-label" style={{ fontSize: 8.5, maxWidth: size - 40 }}>{items[hover].label}</span>
            </>
          ) : center}
        </div>
      </div>
      <ul className="flex flex-col gap-1.5 min-w-0 flex-1">
        {items.map((d, i) => (
          <li key={i} className="flex items-center justify-between gap-3 text-[12.5px]" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="flex items-center gap-2 min-w-0" style={{ color: 'var(--p-text1)' }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: d.color, flexShrink: 0 }} />
              <span className="truncate">{d.label}</span>
            </span>
            <span className="p-mono" style={{ fontSize: 11, color: 'var(--p-text2)' }}>{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ───────────── heatmap dia × hora ───────────── */

const DOW = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export function Heatmap({ grid }) {
  const [hover, setHover] = useState(null)
  return (
    <div className="relative">
      <div className="grid gap-[2px]" style={{ gridTemplateColumns: '30px repeat(24, minmax(0, 1fr))' }} onMouseLeave={() => setHover(null)}>
        {grid.map((row, d) => (
          <div key={d} className="contents">
            <span className="p-mono flex items-center" style={{ fontSize: 9, color: 'var(--p-text3)' }}>{DOW[d]}</span>
            {row.map((v, h) => (
              <div
                key={h}
                onMouseEnter={(e) => {
                  const r = e.currentTarget.parentElement.getBoundingClientRect()
                  const c = e.currentTarget.getBoundingClientRect()
                  setHover({ d, h, v, x: c.left - r.left + c.width / 2, y: c.top - r.top + c.height / 2, w: r.width })
                }}
                style={{
                  aspectRatio: '1 / 0.82',
                  borderRadius: 3,
                  background: v < 0.03 ? 'rgba(255,255,255,0.03)' : `color-mix(in srgb, var(--viz-1) ${Math.round(12 + v * 88)}%, #0d100e)`,
                  outline: hover && hover.d === d && hover.h === h ? '1.5px solid var(--p-text0)' : 'none',
                }}
              />
            ))}
          </div>
        ))}
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="p-mono text-center" style={{ fontSize: 8.5, color: 'var(--p-text3)', paddingTop: 4 }}>{h % 3 === 0 ? `${h}h` : ''}</span>
        ))}
      </div>
      {hover && (
        <Tip x={hover.x} y={hover.y} w={hover.w}>
          <div className="p-label" style={{ fontSize: 9, marginBottom: 3 }}>{DOW[hover.d]} · {String(hover.h).padStart(2, '0')}h</div>
          <div className="p-num" style={{ fontSize: 18 }}>{Math.round(hover.v * 100)}% da frota em operação</div>
        </Tip>
      )}
    </div>
  )
}

/* ───────────── avatar / sigla ───────────── */

export function Monogram({ text, color = 'var(--viz-1)', size = 34 }) {
  return (
    <span
      className="inline-flex items-center justify-center p-num shrink-0"
      style={{
        width: size, height: size, borderRadius: size / 3.2,
        background: `color-mix(in srgb, ${color} 16%, transparent)`,
        border: `1px solid color-mix(in srgb, ${color} 40%, transparent)`,
        color: 'var(--p-text0)', fontSize: size * 0.4,
      }}
    >
      {text}
    </span>
  )
}

/* ───────────── tabela simples com cabeçalho fixo ───────────── */

export function Table({ columns, rows, onRowClick, rowKey, selected }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left" style={{ borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className="p-label font-normal whitespace-nowrap" style={{ padding: '10px 12px', fontSize: 9.5, textAlign: c.align || 'left', borderBottom: '1px solid var(--p-line)' }}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const k = rowKey(r)
            return (
              <tr
                key={k}
                className={`p-row ${onRowClick ? 'cursor-pointer' : ''}`}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                style={{ background: selected === k ? 'rgba(76,175,80,0.07)' : undefined }}
              >
                {columns.map((c) => (
                  <td key={c.key} className="whitespace-nowrap" style={{ padding: '11px 12px', textAlign: c.align || 'left', borderBottom: '1px solid var(--p-line)', color: 'var(--p-text1)' }}>
                    {c.render ? c.render(r) : r[c.key]}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="inline-flex p-[3px] gap-[2px]" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--p-line)', borderRadius: 10 }}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className="p-focus"
          style={{
            height: 28, padding: '0 12px', borderRadius: 7, fontSize: 12, fontWeight: 500,
            background: value === o.value ? 'rgba(255,255,255,0.1)' : 'transparent',
            color: value === o.value ? 'var(--p-text0)' : 'var(--p-text2)',
            border: 'none', cursor: 'pointer', transition: 'background .15s ease',
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
