import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Minus, Crosshair, Maximize2, Route } from 'lucide-react'
import { MAP_W, MAP_H, SITES, toLatLon, fmtCoord } from './data'
import { unitTrail, STATUS_META } from './engine'
import { TONE } from './ui'

/* ───────────── cenário estático (gerado uma vez) ───────────── */

const WATER = 'M0,0 L232,0 C202,50 152,90 122,130 C97,165 82,200 72,240 C62,290 32,340 0,382 Z'
const RIVER = 'M0,600 C120,585 210,610 320,598 C430,586 520,622 640,640 L0,640 Z'

const ROADS = [
  { d: 'M70,330 C280,350 430,380 540,450 C600,490 700,505 1000,535', main: true, label: 'BR-316', lx: 860, ly: 520 },
  { d: 'M520,330 C560,250 640,200 700,160 L1000,120', main: true, label: 'PA-391', lx: 900, ly: 116 },
  { d: 'M380,226 C450,280 480,300 520,330' },
  { d: 'M285,470 C330,400 420,360 520,330' },
  { d: 'M150,212 C230,222 300,226 380,226' },
  { d: 'M870,450 C820,400 780,360 700,300 C640,260 600,300 520,330' },
  { d: 'M380,226 C400,150 470,90 560,40 L620,0' },
  { d: 'M285,470 C270,530 300,580 330,640' },
]

function blob(cx, cy, r, seed, n = 64) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const rr = r * (1 + 0.16 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 5 + seed * 2.3) + 0.05 * Math.cos(a * 7 + seed))
    pts.push(`${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr * 1.35).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`)
  }
  return pts.join('') + 'Z'
}

const CONTOURS = [
  ...Array.from({ length: 7 }, (_, k) => blob(640, 300, 40 + k * 42, 1.3 + k * 0.2)),
  ...Array.from({ length: 4 }, (_, k) => blob(330, 560, 30 + k * 34, 4 + k * 0.3)),
  ...Array.from({ length: 4 }, (_, k) => blob(900, 600, 30 + k * 36, 2 + k * 0.4)),
]

function solarRows(site) {
  const xs = site.poly.map((p) => p[0])
  const ys = site.poly.map((p) => p[1])
  const x0 = Math.min(...xs) + 10
  const x1 = Math.max(...xs) - 10
  const rows = []
  for (let y = Math.min(...ys) + 10; y < Math.max(...ys) - 8; y += 9) rows.push({ x: x0, y, w: x1 - x0 })
  return rows
}

const STATUS_COLOR = (s) => TONE[STATUS_META[s].tone].color

/* ───────────── componente ───────────── */

export default function FleetMap({ fleet, t, ctx, selected, onSelect, height = 420, trails = true, interactive = true, focusSite, lockOn = false, lockZoom = 320 }) {
  const wrap = useRef(null)
  const svg = useRef(null)
  const [vb, setVb] = useState({ x: 0, y: 0, w: MAP_W, h: MAP_H })
  const [size, setSize] = useState({ w: 800, h: height })
  const [hover, setHover] = useState(null)
  const [cursor, setCursor] = useState(null)
  const [follow, setFollow] = useState(false)
  const [showTrails, setShowTrails] = useState(trails)
  const drag = useRef(null)
  const moved = useRef(false)
  const [dragging, setDragging] = useState(false)

  // mede o contêiner (para tooltip e conversão de coordenadas)
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // foco em uma geocerca vinda de fora (ajuste de estado na mudança da prop, sem efeito)
  const [lastFocus, setLastFocus] = useState(null)
  if (focusSite !== lastFocus) {
    setLastFocus(focusSite)
    const s = SITES.find((x) => x.id === focusSite)
    if (s) {
      const w = 360
      const h = (w * MAP_H) / MAP_W
      setVb({ x: s.cx - w / 2, y: s.cy - h / 2, w, h })
    }
  }

  // seguir unidade selecionada
  const selUnit = fleet.find((u) => u.id === selected)
  const followTarget = (follow || lockOn) && selUnit ? selUnit.pos : null
  const base = lockOn ? { x: 0, y: 0, w: lockZoom, h: (lockZoom * MAP_H) / MAP_W } : vb
  const view = followTarget ? { ...base, x: followTarget[0] - base.w / 2, y: followTarget[1] - base.h / 2 } : base

  // escala "meet": o território inteiro sempre visível (o fundo se estende além do canvas)
  const scale = Math.min(size.w / view.w, size.h / view.h)
  const offX = (size.w - view.w * scale) / 2
  const offY = (size.h - view.h * scale) / 2
  const toScreen = ([x, y]) => [(x - view.x) * scale + offX, (y - view.y) * scale + offY]
  const toWorld = (sx, sy) => [(sx - offX) / scale + view.x, (sy - offY) / scale + view.y]

  // zoom com roda — listener não-passivo para poder impedir o scroll da página
  useEffect(() => {
    const el = svg.current
    if (!el || !interactive) return
    const onWheel = (e) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const sx = e.clientX - r.left
      const sy = e.clientY - r.top
      setVb((v) => {
        const sc = Math.min(r.width / v.w, r.height / v.h)
        const ox = (r.width - v.w * sc) / 2
        const oy = (r.height - v.h * sc) / 2
        const wx = (sx - ox) / sc + v.x
        const wy = (sy - oy) / sc + v.y
        const k = e.deltaY > 0 ? 1.15 : 1 / 1.15
        const nw = Math.min(MAP_W * 1.2, Math.max(180, v.w * k))
        const nh = (nw * v.h) / v.w
        return { x: wx - ((wx - v.x) * nw) / v.w, y: wy - ((wy - v.y) * nh) / v.h, w: nw, h: nh }
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [interactive])

  const zoom = (k) => setVb((v) => {
    const nw = Math.min(MAP_W * 1.2, Math.max(180, v.w * k))
    const nh = (nw * v.h) / v.w
    const cx = v.x + v.w / 2
    const cy = v.y + v.h / 2
    return { x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh }
  })

  const onPointerDown = (e) => {
    if (!interactive || e.button !== 0) return
    drag.current = { sx: e.clientX, sy: e.clientY, vb: view, moved: false }
    moved.current = false
    setDragging(true)
  }
  const onPointerMove = (e) => {
    const r = svg.current.getBoundingClientRect()
    setCursor(toWorld(e.clientX - r.left, e.clientY - r.top))
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.sx) / scale
    const dy = (e.clientY - d.sy) / scale
    if (Math.abs(dx) + Math.abs(dy) > 2) {
      if (!d.moved) setFollow(false)
      d.moved = true
      moved.current = true
    }
    if (!d.moved) return
    setVb({ ...d.vb, x: d.vb.x - dx, y: d.vb.y - dy })
  }
  const onPointerUp = () => { drag.current = null; setDragging(false) }

  const trailPaths = useMemo(() => {
    if (!showTrails) return []
    return fleet
      .filter((u) => u.status !== 'manutencao')
      .map((u) => ({ id: u.id, pts: unitTrail(u, t, ctx, u.id === selected ? 90 : 26, 2), status: u.status }))
  }, [fleet, t, ctx, selected, showTrails])

  const k = MAP_W / view.w // fator de zoom (para manter traços finos)
  const breach = fleet.some((u) => u.status === 'alerta')

  return (
    <div ref={wrap} className="relative w-full overflow-hidden select-none" style={{ height, borderRadius: 12, background: '#0a0c0b' }}>
      <svg
        ref={svg}
        width="100%"
        height="100%"
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        preserveAspectRatio="xMidYMid meet"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => { onPointerUp(); setCursor(null) }}
        style={{ display: 'block', cursor: interactive ? (dragging ? 'grabbing' : 'grab') : 'default', touchAction: 'none' }}
        role="img"
        aria-label="Mapa da frota com posições GPS e geocercas"
      >
        <defs>
          <pattern id="map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
          </pattern>
          <radialGradient id="map-vign" cx="50%" cy="45%" r="75%">
            <stop offset="60%" stopColor="#0a0c0b" stopOpacity="0" />
            <stop offset="100%" stopColor="#050605" stopOpacity="0.85" />
          </radialGradient>
          <linearGradient id="water-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0d1a24" />
            <stop offset="1" stopColor="#0a1219" />
          </linearGradient>
        </defs>

        <rect x={-500} y={-500} width={MAP_W + 1000} height={MAP_H + 1000} fill="#0a0c0b" />
        <rect x={-500} y={-500} width={MAP_W + 1000} height={MAP_H + 1000} fill="url(#map-grid)" />

        {CONTOURS.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="rgba(76,175,80,0.07)" strokeWidth={1 / k * 1.1} />
        ))}

        <path d={WATER} fill="url(#water-g)" stroke="rgba(51,140,237,0.25)" strokeWidth={1 / k} />
        <path d={RIVER} fill="url(#water-g)" stroke="rgba(51,140,237,0.25)" strokeWidth={1 / k} />
        <text x={60} y={70} fill="rgba(51,140,237,0.45)" fontSize={11} fontFamily="Space Mono" letterSpacing="3">BAÍA</text>
        <text x={120} y={628} fill="rgba(51,140,237,0.4)" fontSize={10} fontFamily="Space Mono" letterSpacing="3">RIO</text>

        {ROADS.map((r, i) => (
          <g key={i}>
            <path d={r.d} fill="none" stroke={r.main ? 'rgba(255,255,255,0.13)' : 'rgba(255,255,255,0.07)'} strokeWidth={(r.main ? 5 : 2.4) / Math.sqrt(k)} strokeLinecap="round" />
            {r.main && <path d={r.d} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={0.8 / k} strokeDasharray="6 8" />}
            {r.label && <text x={r.lx} y={r.ly} fill="rgba(255,255,255,0.3)" fontSize={9 / Math.sqrt(k)} fontFamily="Space Mono">{r.label}</text>}
          </g>
        ))}

        {/* geocercas */}
        {SITES.map((s) => {
          const alarm = breach && s.id === 'PRT'
          const col = alarm ? 'var(--st-critical)' : s.kind === 'base' ? 'var(--viz-2)' : 'var(--p-green)'
          return (
            <g key={s.id}>
              <polygon
                points={s.poly.map((p) => p.join(',')).join(' ')}
                fill={alarm ? 'rgba(229,72,77,0.07)' : s.kind === 'base' ? 'rgba(51,140,237,0.06)' : 'rgba(76,175,80,0.045)'}
                stroke={col}
                strokeOpacity={alarm ? 0.9 : 0.45}
                strokeWidth={1.2 / k}
                strokeDasharray={`${5 / k} ${4 / k}`}
              />
              {s.kind === 'solar' && solarRows(s).map((r, i) => (
                <rect key={i} x={r.x} y={r.y} width={r.w} height={4} fill="rgba(51,140,237,0.13)" />
              ))}
              <text
                x={s.poly[0][0] + 4 / k}
                y={s.poly[0][1] - 5 / k}
                fill={alarm ? 'var(--st-critical)' : 'rgba(238,240,237,0.55)'}
                fontSize={9.5 / Math.sqrt(k)}
                fontFamily="Space Mono"
                letterSpacing="1.5"
              >
                {s.short}{alarm ? ' · VIOLAÇÃO' : ''}
              </text>
            </g>
          )
        })}

        {/* rastros */}
        {trailPaths.map((tr) => (
          <polyline
            key={tr.id}
            points={tr.pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
            fill="none"
            stroke={tr.id === selected ? 'var(--p-text0)' : STATUS_COLOR(tr.status)}
            strokeOpacity={tr.id === selected ? 0.7 : 0.35}
            strokeWidth={(tr.id === selected ? 1.8 : 1.2) / k}
            strokeDasharray={tr.status === 'alerta' ? `${3 / k} ${3 / k}` : undefined}
            strokeLinecap="round"
          />
        ))}

        {/* unidades */}
        {fleet.map((u) => {
          const col = STATUS_COLOR(u.status)
          const isSel = u.id === selected
          const s = (isSel ? 2.1 : 1.6) / Math.sqrt(k)
          return (
            <g
              key={u.id}
              transform={`translate(${u.pos[0].toFixed(2)},${u.pos[1].toFixed(2)})`}
              onPointerEnter={() => setHover(u.id)}
              onPointerLeave={() => setHover(null)}
              onClick={(e) => { e.stopPropagation(); if (!moved.current) onSelect?.(u.id) }}
              style={{ cursor: 'pointer' }}
            >
              {(u.status === 'alerta' || isSel) && <circle r={7 * s} fill={col} className="p-pulse" />}
              <circle r={14 * s} fill="transparent" />
              {isSel && <circle r={13 * s} fill="none" stroke="var(--p-text0)" strokeWidth={1.2 / k} strokeDasharray={`${3 / k} ${2.5 / k}`} className="p-sweep" />}
              <g transform={`rotate(${u.heading.toFixed(1)}) scale(${s})`}>
                <path d="M0,-9 L6.5,7 L0,3.5 L-6.5,7 Z" fill={col} stroke="#0a0c0b" strokeWidth="1.6" strokeLinejoin="round" />
              </g>
            </g>
          )
        })}

        <rect x={-500} y={-500} width={MAP_W + 1000} height={MAP_H + 1000} fill="url(#map-vign)" pointerEvents="none" />
      </svg>

      {/* tooltip da unidade */}
      {hover && (() => {
        const u = fleet.find((x) => x.id === hover)
        if (!u) return null
        const [sx, sy] = toScreen(u.pos)
        return (
          <div
            className="absolute pointer-events-none z-10 p-in"
            style={{
              left: sx, top: sy,
              transform: `translate(${sx > size.w * 0.6 ? 'calc(-100% - 16px)' : '16px'}, -50%)`,
              background: 'rgba(12,14,13,0.95)', border: '1px solid var(--p-line2)', borderRadius: 10,
              padding: '9px 11px', fontSize: 12, minWidth: 180, boxShadow: '0 12px 32px rgba(0,0,0,.55)',
            }}
          >
            <div className="flex items-center justify-between gap-3 mb-1">
              <span className="p-num" style={{ fontSize: 15 }}>{u.id}</span>
              <span style={{ width: 8, height: 8, borderRadius: 9, background: STATUS_COLOR(u.status) }} />
            </div>
            <div style={{ color: 'var(--p-text2)' }}>{u.modelInfo.type}</div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              <Mini k="VEL" v={`${u.speed}`} u="km/h" />
              <Mini k="COMB" v={`${u.fuel}`} u="%" />
              <Mini k="TEMP" v={`${u.engineTemp}`} u="°C" />
            </div>
            <div className="p-mono mt-2" style={{ fontSize: 9.5, color: 'var(--p-text3)' }}>{fmtCoord(toLatLon(...u.pos))}</div>
          </div>
        )
      })()}

      {interactive && (
        <>
          <div className="absolute right-3 top-3 flex flex-col gap-1.5 z-10">
            <MapBtn label="Aproximar" onClick={() => zoom(1 / 1.35)}><Plus size={15} /></MapBtn>
            <MapBtn label="Afastar" onClick={() => zoom(1.35)}><Minus size={15} /></MapBtn>
            <MapBtn label="Enquadrar tudo" onClick={() => { setFollow(false); setVb({ x: 0, y: 0, w: MAP_W, h: MAP_H }) }}><Maximize2 size={14} /></MapBtn>
            <MapBtn label="Seguir unidade selecionada" active={follow} disabled={!selUnit} onClick={() => setFollow((f) => !f)}><Crosshair size={15} /></MapBtn>
            <MapBtn label="Mostrar rastros" active={showTrails} onClick={() => setShowTrails((s) => !s)}><Route size={15} /></MapBtn>
          </div>
          <div className="absolute left-3 bottom-3 flex items-center gap-3 z-10 flex-wrap" style={{ maxWidth: 'calc(100% - 24px)' }}>
            {['operando', 'ocioso', 'manutencao', 'alerta', 'bloqueado'].map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5" style={{ fontSize: 11, color: 'var(--p-text1)', textShadow: '0 1px 3px #000' }}>
                <span style={{ width: 7, height: 7, borderRadius: 9, background: STATUS_COLOR(s) }} />
                {STATUS_META[s].label}
              </span>
            ))}
          </div>
          <div className="absolute right-3 bottom-3 p-mono z-10 hidden sm:block" style={{ fontSize: 10, color: 'var(--p-text2)', background: 'rgba(10,12,11,0.75)', padding: '4px 8px', borderRadius: 6, border: '1px solid var(--p-line)' }}>
            {cursor ? fmtCoord(toLatLon(...cursor)) : 'GNSS · RTK ±2 cm'} · {Math.round(k * 100)}%
          </div>
        </>
      )}
    </div>
  )
}

function Mini({ k, v, u }) {
  return (
    <div>
      <div className="p-label" style={{ fontSize: 8 }}>{k}</div>
      <div className="p-num" style={{ fontSize: 14 }}>{v}<span style={{ fontSize: 10, color: 'var(--p-text2)', marginLeft: 2 }}>{u}</span></div>
    </div>
  )
}

function MapBtn({ children, onClick, label, active, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="p-focus flex items-center justify-center"
      style={{
        width: 32, height: 32, borderRadius: 9,
        background: active ? 'var(--p-green)' : 'rgba(14,16,15,0.88)',
        color: active ? '#06120a' : 'var(--p-text1)',
        border: `1px solid ${active ? 'var(--p-green)' : 'var(--p-line2)'}`,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        backdropFilter: 'blur(8px)',
      }}
    >
      {children}
    </button>
  )
}
