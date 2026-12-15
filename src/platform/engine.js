/**
 * Motor de simulação do TG//OS — funções puras e determinísticas.
 * Dado o mesmo `t` (ticks de 1 s) e o mesmo contexto, o resultado é sempre o mesmo:
 * nada de Math.random no render.
 */
import { MODELS, SITE_BY_ID, UNITS, TG_FEE, OWNERS, WORK_ORDERS } from './data'

export { TG_FEE }

/* ───────────── utilidades ───────────── */

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const hash = (a, b) => mulberry32(a * 7919 + b * 104729 + 17)()

export const wave = (seed, t) => Math.sin(t * 0.9 + seed * 12.9898) * 0.5 + Math.sin(t * 0.37 + seed * 4.1) * 0.5
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

export function pointInPoly([x, y], poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/* ───────────── movimento ───────────── */

const CYCLE = 45 // ticks por ciclo de trabalho/ociosidade

function isIdleCycle(seed, cycle) {
  return hash(seed, cycle + 11) < 0.12
}

/** ticks efetivamente trabalhados até t (ociosidade congela a posição) */
function workTicks(seed, t) {
  const c = Math.floor(t / CYCLE)
  let idle = 0
  for (let i = 0; i < c; i++) if (isIdleCycle(seed, i)) idle += CYCLE
  if (isIdleCycle(seed, c)) idle += t - c * CYCLE
  return t - idle
}

const INCIDENT_FROM = [150, 215]
const INCIDENT_TO = [34, 336]

/** o relógio da demo começa em T0 para que rastros e históricos curtos já existam ao abrir */
export const T0 = 90

function incidentProgress(tt) {
  return clamp(0.12 + (tt - T0) / 320, 0, 1)
}

/** tempo efetivo da unidade: congela enquanto imobilizada e desconta bloqueios anteriores */
function effT(unit, t, ctx) {
  const at = ctx.immobilized?.[unit.id]
  const paused = ctx.pausedTotal?.[unit.id] || 0
  const base = at != null ? Math.min(t, at) : t
  return Math.max(0, base - paused)
}

function workPos(unit, site, wt) {
  const k = 0.03 + (unit.seed % 4) * 0.006
  const a = wt * k + unit.seed * 1.7
  const x = site.cx + site.rx * 0.8 * Math.sin(a)
  const y = site.cy + site.ry * 0.72 * Math.sin(2 * a + unit.seed)
  return [x, y]
}

export function unitPosition(unit, t, ctx = {}) {
  const site = SITE_BY_ID[unit.site]
  if (unit.mode === 'maintenance') {
    return [site.cx - 14 + (unit.seed % 3) * 9, site.cy + 6]
  }
  if (unit.mode === 'incident') {
    const p = incidentProgress(effT(unit, t, ctx))
    return [INCIDENT_FROM[0] + (INCIDENT_TO[0] - INCIDENT_FROM[0]) * p, INCIDENT_FROM[1] + (INCIDENT_TO[1] - INCIDENT_FROM[1]) * p + Math.sin(p * 9) * 6]
  }
  return workPos(unit, site, workTicks(unit.seed, effT(unit, t, ctx)))
}

export function unitTrail(unit, t, ctx, len = 48, step = 2) {
  const pts = []
  for (let i = len; i >= 0; i--) {
    const tt = Math.max(0, t - i * step)
    pts.push(unitPosition(unit, tt, ctx))
  }
  return pts
}

/* ───────────── estado ao vivo ───────────── */

export function unitState(unit, t, ctx = {}) {
  const model = MODELS[unit.model]
  const site = SITE_BY_ID[unit.site]
  const pos = unitPosition(unit, t, ctx)
  const prev = unitPosition(unit, Math.max(0, t - 1), ctx)
  const dx = pos[0] - prev[0]
  const dy = pos[1] - prev[1]
  const moving = Math.hypot(dx, dy) > 0.01
  const heading = moving ? (Math.atan2(dx, -dy) * 180) / Math.PI : (unit.seed * 47) % 360
  const w = wave(unit.seed, t)
  const immobilized = ctx.immobilized?.[unit.id] != null && t >= ctx.immobilized[unit.id]

  const inFence = pointInPoly(pos, site.poly)
  const et = effT(unit, t, ctx)
  let status
  if (unit.mode === 'maintenance') status = 'manutencao'
  else if (immobilized) status = 'bloqueado'
  else if (unit.mode === 'incident') status = inFence ? 'operando' : 'alerta'
  else status = isIdleCycle(unit.seed, Math.floor(et / CYCLE)) ? 'ocioso' : 'operando'

  const running = status === 'operando' || status === 'alerta'
  const idle = status === 'ocioso'
  const wt = unit.mode === 'work' ? workTicks(unit.seed, et) : unit.mode === 'incident' ? et * 0.4 : 0

  const tempBias = unit.id === 'TG-SY-02' ? 9 : unit.id === 'TG-SE35-03' ? 5 : 0
  const engineTemp = unit.mode === 'maintenance' || immobilized ? 31 : Math.round((running ? 84 : idle ? 71 : 40) + tempBias + w * 3)
  const rpm = running ? Math.round(model.maxRpm * (0.7 + w * 0.08)) : idle ? Math.round(model.maxRpm * 0.28) : 0
  const speed = !running ? 0 : unit.mode === 'incident' ? 6.8 + w * 0.8 : Math.max(0.4, 3.2 + w * 2.1)
  const hydBase = unit.model === 'SE-35' ? 205 : 150
  const hydOsc = unit.id === 'TG-SE35-03' ? Math.sin(t * 1.7) * 18 : w * 4
  const hydraulic = running ? Math.round(hydBase + hydOsc) : idle ? Math.round(hydBase * 0.35) : 0
  const fuel = unit.mode === 'maintenance' ? unit.fuel0 : clamp(unit.fuel0 - wt * 0.0035 * model.fuelLh, 6, 100)
  const hours = unit.hours0 + wt / 360
  const vibBase = unit.id === 'TG-SAG-03' ? 5.4 : unit.id === 'TG-SY-02' ? 3.1 : 2.1
  const vibration = running ? +(vibBase + Math.abs(w) * 0.6).toFixed(1) : idle ? 0.6 : 0
  const signal = unit.id === 'TG-SY-02' ? Math.round(-94 + w * 5) : Math.round(-68 - (unit.seed % 5) * 3 + w * 3)
  const sats = unit.id === 'TG-SY-02' ? 7 : 12 + (unit.seed % 5)
  const battery = running ? +(13.9 + w * 0.2).toFixed(1) : +(12.6 + w * 0.05).toFixed(1)
  const load = running ? Math.round(clamp(62 + w * 22, 5, 99)) : 0
  const consumption = running ? +(model.fuelLh * (0.9 + w * 0.15)).toFixed(1) : idle ? +(model.fuelLh * 0.32).toFixed(1) : 0

  return {
    ...unit,
    modelInfo: model,
    siteInfo: site,
    pos,
    heading,
    status,
    inFence,
    immobilized,
    engineTemp,
    rpm,
    speed: +speed.toFixed(1),
    hydraulic,
    fuel: Math.round(fuel),
    hours,
    vibration,
    signal,
    sats,
    battery,
    load,
    consumption,
  }
}

/** primeiro tick em que a unidade do cenário de incidente sai da geocerca (sem intervenção) */
export const BREACH_T = (() => {
  const u = UNITS.find((x) => x.mode === 'incident')
  for (let t = T0; t < T0 + 4000; t++) if (!pointInPoly(unitPosition(u, t, {}), SITE_BY_ID[u.site].poly)) return t
  return Infinity
})()

export function fleetState(t, ctx) {
  return UNITS.map((u) => unitState(u, t, ctx))
}

export const STATUS_META = {
  operando: { label: 'Operando', tone: 'good' },
  ocioso: { label: 'Ocioso', tone: 'neutral' },
  manutencao: { label: 'Manutenção', tone: 'warning' },
  alerta: { label: 'Alerta', tone: 'critical' },
  bloqueado: { label: 'Imobilizado', tone: 'serious' },
}

/* ───────────── receita ───────────── */

export const DAYS = 30

/** horas faturadas por unidade e dia (dia 0 = 29 dias atrás, dia 29 = hoje) */
export function billedHours(unit, day) {
  const r = mulberry32(unit.seed * 1000 + day)
  const weekday = (day + 1) % 7 // 0 = domingo simulado
  if (weekday === 0) return 0
  if (unit.mode === 'maintenance' && day >= DAYS - 4) return 0
  if (unit.id === 'TG-SE35-03' && day % 9 === 4) return 2.5
  const base = weekday === 6 ? 4.2 : 7.4
  return +(base + (r() - 0.45) * 2.6).toFixed(1)
}

/** fração do dia de hoje já decorrida, para a receita "ao vivo" */
export function todayFraction(t) {
  return clamp(0.42 + (t - T0) / 3600, 0, 1)
}

export function unitRevenueSeries(unit, t) {
  const rate = MODELS[unit.model].rate
  return Array.from({ length: DAYS }, (_, d) => {
    const h = billedHours(unit, d) * (d === DAYS - 1 ? todayFraction(t) : 1)
    return h * rate
  })
}

export function fleetRevenueSeries(t) {
  const per = UNITS.map((u) => unitRevenueSeries(u, t))
  return Array.from({ length: DAYS }, (_, d) => per.reduce((a, s) => a + s[d], 0))
}

/** custo operacional mensal atribuído ao proprietário (seguro, telemetria, manutenção) */
export function unitOpex(unit) {
  const model = MODELS[unit.model]
  const insurance = model.assetValue * 0.0012
  const telemetry = 89
  const maint = WORK_ORDERS.filter((w) => w.unit === unit.id).reduce((a, w) => a + w.cost, 0)
  const reserve = model.assetValue * 0.006
  // manutenção é paga pelo fundo de reserva técnica (aporte mensal fixo), não direto do repasse
  return { insurance, telemetry, maint, reserve, total: insurance + telemetry + reserve }
}

export function unitEconomics(unit, t) {
  const model = MODELS[unit.model]
  const series = unitRevenueSeries(unit, t)
  const gross = series.reduce((a, v) => a + v, 0)
  const hours = Array.from({ length: DAYS }, (_, d) => billedHours(unit, d)).reduce((a, v) => a + v, 0)
  const fee = gross * TG_FEE
  const opex = unitOpex(unit)
  const net = gross - fee - opex.total
  const yieldM = net / model.assetValue
  const utilization = hours / (DAYS * 8)
  return { gross, fee, opex, net, yieldM, utilization, hours, payback: net > 0 ? model.assetValue / net : Infinity, series }
}

export function ownerPortfolio(ownerId, t) {
  const units = UNITS.filter((u) => u.owner === ownerId)
  const eco = units.map((u) => ({ unit: u, ...unitEconomics(u, t) }))
  const sum = (k) => eco.reduce((a, e) => a + e[k], 0)
  const capital = units.reduce((a, u) => a + MODELS[u.model].assetValue, 0)
  const net = sum('net')
  return {
    owner: OWNERS.find((o) => o.id === ownerId),
    units: eco,
    capital,
    gross: sum('gross'),
    fee: sum('fee'),
    opex: eco.reduce((a, e) => a + e.opex.total, 0),
    net,
    yieldM: capital ? net / capital : 0,
    utilization: eco.length ? sum('utilization') / eco.length : 0,
  }
}

/** histórico mensal (12 meses) + projeção (3 meses) com banda de incerteza */
export const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function monthlyHistory() {
  const r = mulberry32(2026)
  const fleetSize = [6, 6, 7, 8, 8, 9, 10, 11, 12, 12, 13, 14]
  const seasonal = [0.78, 0.74, 0.8, 0.88, 0.97, 1.04, 1.08, 1.1, 1.06, 1.0, 0.95, 0.92]
  return fleetSize.map((n, i) => ({
    month: MONTHS[i],
    revenue: Math.round(n * 10400 * seasonal[i] * (0.94 + r() * 0.1)),
    units: n,
  }))
}

export function forecast(history) {
  const last = history[history.length - 1].revenue
  const growth = [1.02, 1.06, 1.11]
  const labels = ['jan', 'fev', 'mar']
  return growth.map((g, i) => ({
    month: labels[i],
    revenue: Math.round(last * g * [0.86, 0.84, 0.9][i] + 14 * 10400 * 0.06 * (i + 1)),
    lo: 0,
    hi: 0,
  })).map((f, i) => ({ ...f, lo: Math.round(f.revenue * (1 - 0.06 - i * 0.03)), hi: Math.round(f.revenue * (1 + 0.06 + i * 0.03)) }))
}

/** utilização média por dia da semana × hora (0–1) */
export function utilizationHeatmap() {
  const r = mulberry32(77)
  return Array.from({ length: 7 }, (_, d) =>
    Array.from({ length: 24 }, (_, h) => {
      if (d === 0) return h >= 7 && h <= 11 ? 0.12 + r() * 0.08 : 0.02 * r()
      if (h < 6 || h > 19) return h === 5 || h === 20 ? 0.08 + r() * 0.06 : 0.015 * r()
      const curve = Math.sin(((h - 6) / 13) * Math.PI)
      const lunch = h === 12 ? 0.55 : 1
      const sat = d === 6 ? 0.55 : 1
      return clamp((0.48 + curve * 0.46) * lunch * sat + (r() - 0.5) * 0.08, 0, 1)
    })
  )
}

/* ───────────── formatação ───────────── */

const brl0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const num1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
const num0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

export const fmt = {
  brl: (v) => brl0.format(v),
  brlK: (v) => (Math.abs(v) >= 1e6 ? `R$ ${num1.format(v / 1e6)} mi` : Math.abs(v) >= 1e3 ? `R$ ${num1.format(v / 1e3)} mil` : brl0.format(v)),
  pct: (v, d = 0) => `${(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d })}%`,
  n0: (v) => num0.format(v),
  n1: (v) => num1.format(v),
}
