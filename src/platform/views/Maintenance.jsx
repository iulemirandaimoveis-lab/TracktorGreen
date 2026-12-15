import { useMemo, useState } from 'react'
import { BrainCircuit, KanbanSquare, CalendarClock, HeartPulse, ArrowRight, Check } from 'lucide-react'
import { useLive } from '../store'
import { useShell } from '../shell'
import { fmt } from '../engine'
import { PREDICTIONS, WORK_ORDERS, UNIT_BY_ID } from '../data'
import { Panel, Stat, Meter, Ring, ToneTag, TONE } from '../ui'

const STAGES = [
  { id: 'open', label: 'Abertas' },
  { id: 'scheduled', label: 'Agendadas' },
  { id: 'exec', label: 'Em execução' },
  { id: 'done', label: 'Concluídas' },
]

const KIND_COLOR = { Preditiva: 'var(--viz-4)', Preventiva: 'var(--viz-2)', Corretiva: 'var(--viz-3)' }

function components(u) {
  return u.modelInfo.components.map((c, i) => {
    const offset = (u.seed * 37 + i * 53) % c.interval
    const used = (u.hours + offset) % c.interval
    return { ...c, life: 1 - used / c.interval, remaining: c.interval - used }
  })
}

export default function Maintenance() {
  const live = useLive()
  const { openUnit } = useShell()
  const [orders, setOrders] = useState(WORK_ORDERS)
  const [scheduled, setScheduled] = useState({})

  const advance = (id) => {
    setOrders((os) => os.map((o) => {
      if (o.id !== id) return o
      const i = STAGES.findIndex((s) => s.id === o.stage)
      const next = STAGES[Math.min(STAGES.length - 1, i + 1)].id
      live.log('neutral', o.unit, `${o.id} movida para “${STAGES.find((s) => s.id === next).label}”`)
      return { ...o, stage: next }
    }))
  }

  const schedule = (p) => {
    setScheduled((s) => ({ ...s, [p.id]: true }))
    live.toast(`OS preditiva criada · ${p.unit}`, 'good', `${p.component} — equipe e peças reservadas`)
    live.log('good', p.unit, `OS preditiva gerada pela IA: ${p.component}`)
  }

  const upcoming = useMemo(() => live.fleet
    .flatMap((u) => components(u).map((c) => ({ u, c, days: Math.max(0, Math.round(c.remaining / 7.4)) })))
    .filter((x) => x.days <= 14)
    .sort((a, b) => a.days - b.days)
    .slice(0, 9), [live.fleet])

  const avoided = PREDICTIONS.reduce((a, p) => a + p.avoided, 0)

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 lg:gap-4">
        <Stat label="Disponibilidade técnica" value="93,4%" delta={1.8} sub="últimos 30 dias" />
        <Stat label="MTBF" value="412" unit="h" delta={9.5} sub="entre falhas" />
        <Stat label="MTTR" value="5,2" unit="h" delta={-14} deltaGood={false} sub="tempo de reparo" />
        <Stat label="Custo manutenção / h" value="R$ 6,80" delta={-6.2} deltaGood={false} sub="vs. trimestre" />
        <Stat label="Parada evitada (IA)" value={fmt.brlK(avoided)} sub="3 falhas antecipadas" />
      </div>

      <Panel title="Manutenção preditiva · modelos de anomalia por assinatura de vibração, pressão e temperatura" icon={BrainCircuit}>
        <div className="grid lg:grid-cols-3 gap-3">
          {PREDICTIONS.map((p) => {
            const u = live.fleet.find((x) => x.id === p.unit)
            const tone = TONE[p.severity]
            return (
              <div key={p.id} className="p-panel p-4 flex flex-col gap-3" style={{ borderColor: `color-mix(in srgb, ${tone.color} 40%, transparent)` }}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <button onClick={() => openUnit(p.unit)} className="p-num" style={{ fontSize: 19, background: 'none', border: 'none', color: 'var(--p-text0)', cursor: 'pointer', padding: 0 }}>{p.unit}</button>
                    <div style={{ fontSize: 13.5, color: 'var(--p-text0)', fontWeight: 600 }}>{p.component}</div>
                  </div>
                  <Ring value={p.prob * 100} size={64} stroke={6} unit="%" color={tone.color} />
                </div>
                <ToneTag tone={p.severity}>{p.signal}</ToneTag>
                <div className="grid grid-cols-2 gap-2" style={{ fontSize: 12 }}>
                  <div><div className="p-label" style={{ fontSize: 8.5 }}>Janela de falha</div><div className="p-num" style={{ fontSize: 18 }}>{p.days} dias</div></div>
                  <div><div className="p-label" style={{ fontSize: 8.5 }}>Custo evitado</div><div className="p-num" style={{ fontSize: 18 }}>{fmt.brl(p.avoided)}</div></div>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--p-text1)' }}>→ {p.action}</div>
                <div className="flex items-center justify-between gap-2 mt-auto">
                  <span className="p-mono" style={{ fontSize: 10.5, color: 'var(--p-text3)' }}>leitura atual: {p.unit.includes('SE35') ? `${u.hydraulic} bar` : p.unit.includes('SAG') ? `${u.vibration} mm/s` : `${u.engineTemp} °C`}</span>
                  <button className="p-btn" style={{ height: 32, fontSize: 12.5 }} onClick={() => schedule(p)} disabled={scheduled[p.id]}>
                    {scheduled[p.id] ? <><Check size={13} /> OS criada</> : 'Gerar OS'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </Panel>

      <Panel title="Ordens de serviço" icon={KanbanSquare}>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {STAGES.map((s) => {
            const items = orders.filter((o) => o.stage === s.id)
            return (
              <div key={s.id} className="flex flex-col gap-2 p-2" style={{ background: 'rgba(255,255,255,0.015)', borderRadius: 12, border: '1px solid var(--p-line)' }}>
                <div className="flex items-center justify-between px-2 pt-1">
                  <span className="p-label">{s.label}</span>
                  <span className="p-mono" style={{ fontSize: 11, color: 'var(--p-text2)' }}>{items.length}</span>
                </div>
                {items.map((o) => (
                  <div key={o.id} className="p-panel p-3 p-in" style={{ background: 'var(--p-panel)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="p-mono" style={{ fontSize: 10.5, color: 'var(--p-text3)' }}>{o.id}</span>
                      <span className="p-chip" style={{ height: 19, fontSize: 10 }}><span style={{ width: 6, height: 6, borderRadius: 6, background: KIND_COLOR[o.kind] }} />{o.kind}</span>
                    </div>
                    <div className="mt-1.5" style={{ fontSize: 13.5, color: 'var(--p-text0)', lineHeight: 1.3 }}>{o.title}</div>
                    <div className="mt-1" style={{ fontSize: 12, color: 'var(--p-text2)' }}>{o.unit} · {o.tech}</div>
                    <div className="flex items-center justify-between mt-2.5">
                      <span style={{ fontSize: 11.5, color: 'var(--p-text2)' }}>{o.eta} · {fmt.brl(o.cost)}</span>
                      {o.stage !== 'done' && (
                        <button className="p-btn" style={{ height: 26, fontSize: 11.5, padding: '0 9px' }} onClick={() => advance(o.id)} aria-label={`Avançar ${o.id}`}>
                          <ArrowRight size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </Panel>

      <div className="grid xl:grid-cols-2 gap-4 lg:gap-5">
        <Panel title="Saúde da frota" icon={HeartPulse}>
          <div className="grid sm:grid-cols-2 gap-x-6">
            {live.fleet.slice().sort((a, b) => a.health - b.health).map((u) => {
              const worst = components(u).sort((a, b) => a.life - b.life)[0]
              return (
                <button key={u.id} onClick={() => openUnit(u.id)} className="flex items-center gap-3 py-2.5 text-left" style={{ background: 'none', border: 'none', borderBottom: '1px solid var(--p-line)', cursor: 'pointer', color: 'inherit' }}>
                  <span className="p-num" style={{ width: 34, fontSize: 19, color: u.health < 70 ? 'var(--st-serious)' : u.health < 85 ? 'var(--st-warning)' : 'var(--p-text0)' }}>{u.health}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block" style={{ fontSize: 13 }}>{u.id}</span>
                    <span className="block truncate" style={{ fontSize: 11.5, color: 'var(--p-text3)' }}>{worst.name} · {Math.round(worst.life * 100)}% de vida</span>
                  </span>
                  <span style={{ width: 64 }}><Meter value={u.health} tone={u.health < 70 ? 'serious' : u.health < 85 ? 'warning' : 'good'} height={5} /></span>
                </button>
              )
            })}
          </div>
        </Panel>

        <Panel title="Preventivas previstas · próximos 14 dias" icon={CalendarClock}>
          <ul className="flex flex-col">
            {upcoming.map(({ u, c, days }) => (
              <li key={`${u.id}-${c.key}`} className="flex items-center gap-4 py-2.5" style={{ borderBottom: '1px solid var(--p-line)' }}>
                <div className="text-center shrink-0" style={{ width: 48 }}>
                  <div className="p-num" style={{ fontSize: 22, lineHeight: 1, color: days <= 2 ? 'var(--st-warning)' : 'var(--p-text0)' }}>{days === 0 ? 'hoje' : days}</div>
                  {days > 0 && <div className="p-label" style={{ fontSize: 8 }}>{days === 1 ? 'dia' : 'dias'}</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <div style={{ fontSize: 13.5 }}>{c.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--p-text2)' }}>{u.id} · {UNIT_BY_ID[u.id].site === 'BASE' ? 'Base TG' : u.siteInfo.name} · {Math.round(c.remaining)} h restantes</div>
                </div>
                <span style={{ width: 80 }}><Meter value={c.life * 100} tone={c.life < 0.12 ? 'serious' : 'warning'} height={5} /></span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
