import { useMemo, useState } from 'react'
import { Radio, Sparkles, ArrowRight, Map as MapIcon, Activity, Grid3x3, Trophy, PieChart } from 'lucide-react'
import { useLive } from '../store'
import { useShell } from '../shell'
import { dayLabels, dayNames } from '../dates'
import { fleetRevenueSeries, monthlyHistory, utilizationHeatmap, unitEconomics, STATUS_META, fmt, mulberry32 } from '../engine'
import { UNITS, PREDICTIONS } from '../data'
import { Panel, Stat, BarChart, Donut, Heatmap, HBar, ToneTag, TONE } from '../ui'
import FleetMap from '../FleetMap'

const HEAT = utilizationHeatmap()
const HIST = monthlyHistory()

/** feed operacional sintético — deriva do relógio, determinístico */
function feed(t, fleet) {
  const kinds = [
    (u) => ['good', `${u.id} concluiu ciclo de trabalho em ${u.siteInfo.short.toLowerCase()}`],
    (u) => ['neutral', `${u.id} sincronizou ${(120 + (u.seed * 37) % 400)} pontos de telemetria`],
    (u) => ['good', `${u.id} registrou ${fmt.n1(0.4 + (u.seed % 5) * 0.3)} ha roçados na última hora`],
    (u) => ['neutral', `${u.id} entrou em modo ocioso — motor em marcha lenta`],
    (u) => ['warning', `${u.id} com combustível abaixo de ${u.fuel + 5}% — reabastecimento sugerido`],
  ]
  const out = []
  const active = fleet.filter((u) => u.status !== 'manutencao')
  for (let k = 0; k < 7; k++) {
    const slot = Math.floor(t / 6) - k + 1000
    const r = mulberry32(slot * 31 + 7)
    const u = active[Math.floor(r() * active.length)]
    const [tone, msg] = kinds[Math.floor(r() * kinds.length)](u)
    out.push({ id: `f${slot}`, tone, msg, ago: k === 0 ? 'agora' : `${k * 6 + (t % 6)} s` })
  }
  return out
}

export default function Overview() {
  const live = useLive()
  const { go, openUnit } = useShell()
  const { fleet, t } = live

  const series = useMemo(() => fleetRevenueSeries(t), [t])
  const labels = useState(dayLabels)[0]
  const names = useState(dayNames)[0]
  const today = series[series.length - 1]
  const month = series.reduce((a, v) => a + v, 0)
  const mom = ((HIST[11].revenue - HIST[10].revenue) / HIST[10].revenue) * 100

  const counts = fleet.reduce((a, u) => ({ ...a, [u.status]: (a[u.status] || 0) + 1 }), {})
  const operating = counts.operando || 0
  const availability = (fleet.length - (counts.manutencao || 0)) / fleet.length
  const alerts = fleet.filter((u) => u.status === 'alerta').length + PREDICTIONS.filter((p) => p.severity === 'critical').length

  const ranking = useMemo(
    () => UNITS.map((u) => ({ u, ...unitEconomics(u, t) })).sort((a, b) => b.gross - a.gross).slice(0, 6),
    [t]
  )

  const statusItems = ['operando', 'ocioso', 'manutencao', 'alerta', 'bloqueado']
    .filter((s) => counts[s])
    .map((s) => ({ label: STATUS_META[s].label, value: counts[s], color: TONE[STATUS_META[s].tone].color }))

  const events = feed(t, fleet)
  const sparkToday = series.slice(-14)

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      {/* números-herói */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 lg:gap-4">
        <Stat label="Receita hoje · ao vivo" value={fmt.brlK(today)} sub="atualiza a cada segundo" spark={sparkToday} />
        <Stat label="Receita 30 dias" value={fmt.brlK(month)} delta={mom} sub="vs. mês anterior" />
        <Stat label="Operando agora" value={operating} unit={`/ ${fleet.length}`} sub={`${counts.ocioso || 0} ociosos · ${counts.manutencao || 0} em OS`} />
        <Stat label="Disponibilidade" value={fmt.pct(availability, 1)} delta={2.1} sub="meta 92%" />
        <Stat label="Alertas críticos" value={alerts} sub={alerts ? 'requerem ação' : 'operação normal'} />
      </div>

      {/* mapa + feed */}
      <div className="grid xl:grid-cols-3 gap-4 lg:gap-5">
        <Panel
          title="Frota em tempo real · GNSS"
          icon={MapIcon}
          className="xl:col-span-2"
          action={<button className="p-btn" style={{ height: 30, fontSize: 12 }} onClick={() => go('mapa')}>Abrir mapa <ArrowRight size={13} /></button>}
        >
          <FleetMap fleet={fleet} t={t} ctx={live.ctx} selected={null} onSelect={openUnit} height="clamp(260px, 52vw, 440px)" />
        </Panel>

        <div className="flex flex-col gap-4 lg:gap-5 min-w-0">
          <Panel title="Feed operacional" icon={Radio} action={<span className="flex items-center gap-1.5" style={{ fontSize: 11, color: 'var(--p-text2)' }}><span className="p-blink" style={{ width: 6, height: 6, borderRadius: 6, background: 'var(--st-good)' }} />stream</span>}>
            <ul className="flex flex-col">
              {[...live.securityEvents.filter((e) => e.level === 'critical').slice(0, 1).map((e) => ({ id: e.id, tone: 'critical', msg: `${e.unit} · ${e.msg}`, ago: e.t })), ...events].slice(0, 7).map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 py-2.5" style={{ borderBottom: '1px solid var(--p-line)' }}>
                  <ToneTag tone={e.tone}><span style={{ color: e.tone === 'critical' ? 'var(--p-text0)' : undefined }}>{e.msg}</span></ToneTag>
                  <span className="p-mono shrink-0" style={{ fontSize: 10, color: 'var(--p-text3)' }}>{e.ago}</span>
                </li>
              ))}
            </ul>
          </Panel>

          <button onClick={() => go('inteligencia')} className="p-panel p-focus text-left px-5 py-4 relative overflow-hidden" style={{ cursor: 'pointer', borderColor: 'rgba(76,175,80,0.3)', background: 'linear-gradient(135deg, rgba(76,175,80,0.12), rgba(51,140,237,0.06))' }}>
            <div className="flex items-center gap-2 p-label" style={{ color: 'var(--p-green)' }}><Sparkles size={13} /> TG Intelligence</div>
            <p className="mt-2" style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--p-text0)' }}>
              Antecipar a OS da <strong>TG-SE35-03</strong> para quinta (chuva prevista) evita ~{fmt.brl(14200)} em parada não programada e preserva o contrato da BR-316.
            </p>
            <span className="flex items-center gap-1.5 mt-3" style={{ fontSize: 12.5, color: 'var(--p-text1)' }}>Ver 6 recomendações <ArrowRight size={13} /></span>
          </button>
        </div>
      </div>

      {/* receita + status */}
      <div className="grid xl:grid-cols-3 gap-4 lg:gap-5">
        <Panel title="Receita diária da frota · 30 dias" icon={Activity} className="xl:col-span-2" action={<button className="p-btn" style={{ height: 30, fontSize: 12 }} onClick={() => go('receita')}>Financeiro <ArrowRight size={13} /></button>}>
          <BarChart
            items={series.map((v, i) => ({ value: v, label: names[i], short: labels[i], note: i === series.length - 1 ? 'hoje · parcial, ao vivo' : v === 0 ? 'domingo · sem faturamento' : undefined, color: i === series.length - 1 ? 'var(--viz-2)' : undefined }))}
            height={230}
            format={fmt.brl}
          />
        </Panel>
        <Panel title="Estado da frota" icon={PieChart}>
          <div className="pt-2">
            <Donut
              items={statusItems}
              size={156}
              center={<><span className="p-num" style={{ fontSize: 30 }}>{fleet.length}</span><span className="p-label" style={{ fontSize: 8.5 }}>ativos</span></>}
              format={(v) => `${v} ativos`}
            />
          </div>
        </Panel>
      </div>

      {/* utilização + ranking */}
      <div className="grid xl:grid-cols-3 gap-4 lg:gap-5">
        <Panel title="Utilização da frota · dia da semana × hora" icon={Grid3x3} className="xl:col-span-2">
          <Heatmap grid={HEAT} />
          <div className="flex items-center gap-2 mt-3" style={{ fontSize: 11, color: 'var(--p-text2)' }}>
            <span>0%</span>
            <span style={{ flex: '0 0 120px', height: 6, borderRadius: 3, background: 'linear-gradient(90deg, color-mix(in srgb, var(--viz-1) 12%, #0d100e), var(--viz-1))' }} />
            <span>100%</span>
            <span className="ml-auto">Janela ociosa recorrente: sáb. à tarde e 12h — capacidade vendável</span>
          </div>
        </Panel>
        <Panel title="Ativos que mais faturam · 30 dias" icon={Trophy}>
          {ranking.map((r) => (
            <button key={r.u.id} onClick={() => openUnit(r.u.id)} className="w-full text-left" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'inherit' }}>
              <HBar label={r.u.id} sub={r.u.model} value={r.gross} max={ranking[0].gross} right={fmt.brlK(r.gross)} />
            </button>
          ))}
        </Panel>
      </div>
    </div>
  )
}
