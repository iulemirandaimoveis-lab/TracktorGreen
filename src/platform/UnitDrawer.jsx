import { useMemo } from 'react'
import {
  X, Lock, LockOpen, Siren, Crosshair, Camera, Leaf, Stethoscope, Fuel, Signal, Satellite, BatteryMedium,
  Gauge, Timer, Activity, Weight, MapPin, IdCard, Building2, FileText,
} from 'lucide-react'
import { useLive } from './store'
import { unitState, unitEconomics, fmt } from './engine'
import { OWNER_BY_ID, OPERATORS, CONTRACTS, PREDICTIONS, toLatLon, fmtCoord } from './data'
import { StatusPill, Ring, Sparkline, Meter, ToneTag } from './ui'
import FleetMap from './FleetMap'

export default function UnitDrawer({ id, onClose }) {
  const live = useLive()
  const u = live.fleet.find((x) => x.id === id)

  // histórico curto de telemetria (últimos 40 s) — mesmo motor, ticks anteriores
  const history = useMemo(() => {
    const h = { rpm: [], temp: [], hyd: [] }
    if (!u) return h
    for (let i = 39; i >= 0; i--) {
      const s = unitState(u, Math.max(0, live.t - i), live.ctx)
      h.rpm.push(s.rpm)
      h.temp.push(s.engineTemp)
      h.hyd.push(s.hydraulic)
    }
    return h
  }, [u, live.t, live.ctx])

  const eco = useMemo(() => (u ? unitEconomics(u, live.t) : null), [u, live.t])
  if (!u) return null

  const m = u.modelInfo
  const owner = OWNER_BY_ID[u.owner]
  const op = OPERATORS.find((o) => o.id === u.op)
  const contract = CONTRACTS.find((c) => c.units.includes(u.id))
  const preds = PREDICTIONS.filter((p) => p.unit === u.id)
  const locked = u.immobilized
  const events = live.securityEvents.filter((e) => e.unit === u.id).slice(0, 4)

  const comps = m.components.map((c, i) => {
    const offset = (u.seed * 37 + i * 53) % c.interval
    const used = (u.hours + offset) % c.interval
    return { ...c, life: 1 - used / c.interval, remaining: c.interval - used }
  })

  return (
    <div className="fixed inset-0 z-50 flex justify-end" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(3px)' }} onClick={onClose}>
      <aside
        className="h-full w-full max-w-[560px] overflow-y-auto"
        style={{ background: '#0b0d0c', borderLeft: '1px solid var(--p-line2)', animation: 'p-in .3s ease both' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`Detalhes do ativo ${u.id}`}
      >
        {/* cabeçalho */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-6 h-16" style={{ background: 'rgba(11,13,12,0.9)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--p-line)' }}>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="p-num" style={{ fontSize: 22 }}>{u.id}</span>
              <StatusPill status={u.status} size="sm" />
            </div>
            <div style={{ fontSize: 12, color: 'var(--p-text2)' }}>{m.type} · {m.name}</div>
          </div>
          <button className="p-btn" onClick={onClose} aria-label="Fechar" style={{ width: 36, padding: 0 }}><X size={16} /></button>
        </div>

        {/* herói — o "carro" */}
        <div className="relative mx-6 mt-5 overflow-hidden" style={{ borderRadius: 18, height: 230, background: m.studio ? 'radial-gradient(ellipse at 50% 60%, #e9ebe8 0%, #b9bdb8 70%, #8c918b 100%)' : '#111' }}>
          <img src={m.photoFull} alt={`${m.name} — ${m.type}`} className="absolute inset-0 w-full h-full" style={{ objectFit: m.studio ? 'contain' : 'cover', padding: m.studio ? 14 : 0, mixBlendMode: m.studio ? 'multiply' : 'normal' }} />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(8,10,9,0.92) 100%)' }} />
          <div className="absolute left-4 right-4 bottom-3 flex items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2" style={{ fontSize: 13, color: '#fff' }}>
                {locked ? <Lock size={14} color="var(--st-serious)" /> : <LockOpen size={14} color="var(--st-good)" />}
                {locked ? 'Imobilizado remotamente' : 'Ignição liberada'}
              </div>
              <div className="flex items-center gap-1.5 mt-1" style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>
                <MapPin size={12} /> {u.siteInfo.name} · {u.inFence ? 'dentro da geocerca' : 'FORA da geocerca'}
              </div>
            </div>
            <div className="text-right" style={{ color: '#fff' }}>
              <div className="p-num" style={{ fontSize: 32, lineHeight: 1 }}>{u.fuel}<span style={{ fontSize: 15, opacity: 0.7 }}>%</span></div>
              <div style={{ fontSize: 11, opacity: 0.75 }}>≈ {Math.round((u.fuel / 100) * m.tankL / Math.max(0.1, m.fuelLh))} h de autonomia</div>
            </div>
          </div>
        </div>

        {/* comandos remotos */}
        <div className="grid grid-cols-6 gap-2 px-6 mt-5">
          {locked ? (
            <CmdBtn icon={LockOpen} label="Liberar" onClick={() => live.release(u.id)} />
          ) : (
            <CmdBtn icon={Lock} label="Imobilizar" danger onClick={() => live.immobilize(u.id)} disabled={u.status === 'manutencao'} />
          )}
          <CmdBtn icon={Siren} label="Sirene" onClick={() => live.command(u.id, 'horn')} />
          <CmdBtn icon={Crosshair} label="Localizar" onClick={() => live.command(u.id, 'locate')} />
          <CmdBtn icon={Camera} label="Câmera" onClick={() => live.command(u.id, 'cam')} />
          <CmdBtn icon={Leaf} label="Modo ECO" onClick={() => live.command(u.id, 'eco')} />
          <CmdBtn icon={Stethoscope} label="Diagnóst." onClick={() => live.command(u.id, 'diag')} />
        </div>

        {/* instrumentos */}
        <Section title="Telemetria ao vivo · 1 Hz">
          <div className="grid grid-cols-3 gap-2 justify-items-center [&>*]:scale-[0.8] sm:[&>*]:scale-100 -my-3 sm:my-0">
            <Ring value={u.rpm} max={m.maxRpm} size={124} label="RPM" display={fmt.n0(u.rpm)} color="var(--viz-2)" />
            <Ring value={u.engineTemp} max={120} size={124} label="Motor" unit="°C" color={u.engineTemp > 92 ? 'var(--st-serious)' : 'var(--viz-1)'} />
            <Ring value={u.hydraulic} max={260} size={124} label="Hidráulica" unit="bar" color="var(--viz-4)" />
          </div>
          <div className="grid grid-cols-3 gap-3 mt-3">
            <SparkCard label="RPM · 40 s" data={history.rpm} color="var(--viz-2)" />
            <SparkCard label="Temp. · 40 s" data={history.temp} color="var(--viz-1)" />
            <SparkCard label="Pressão · 40 s" data={history.hyd} color="var(--viz-4)" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
            <Readout icon={Gauge} k="Velocidade" v={u.speed} u="km/h" />
            <Readout icon={Timer} k="Horímetro" v={fmt.n1(u.hours)} u="h" />
            <Readout icon={Fuel} k="Consumo" v={u.consumption} u="L/h" />
            <Readout icon={Weight} k="Carga motor" v={u.load} u="%" />
            <Readout icon={Activity} k="Vibração" v={u.vibration} u="mm/s" warn={u.vibration > 4} />
            <Readout icon={BatteryMedium} k="Bateria" v={u.battery} u="V" />
            <Readout icon={Signal} k="LTE" v={u.signal} u="dBm" warn={u.signal < -90} />
            <Readout icon={Satellite} k="Satélites" v={u.sats} u="GNSS" warn={u.sats < 9} />
          </div>
        </Section>

        {/* posição */}
        <Section title="Posição GNSS">
          <FleetMap fleet={live.fleet} t={live.t} ctx={live.ctx} selected={u.id} height={200} interactive={false} lockOn lockZoom={300} />
          <div className="p-mono mt-2" style={{ fontSize: 11, color: 'var(--p-text2)' }}>{fmtCoord(toLatLon(...u.pos))} · rumo {Math.round((u.heading + 360) % 360)}°</div>
        </Section>

        {/* manutenção */}
        <Section title="Saúde e componentes">
          <div className="flex items-center gap-4 mb-4">
            <Ring value={u.health} size={84} stroke={7} label="saúde" color={u.health < 70 ? 'var(--st-serious)' : u.health < 85 ? 'var(--st-warning)' : 'var(--st-good)'} />
            <div className="flex-1 flex flex-col gap-2">
              {preds.length ? preds.map((p) => (
                <div key={p.id} className="p-panel px-3 py-2.5" style={{ borderColor: 'rgba(241,138,89,0.35)' }}>
                  <ToneTag tone={p.severity}><strong style={{ color: 'var(--p-text0)' }}>{p.component}</strong> · {Math.round(p.prob * 100)}% em {p.days} dias</ToneTag>
                  <div style={{ fontSize: 12, color: 'var(--p-text2)', marginTop: 3 }}>{p.signal}</div>
                </div>
              )) : <ToneTag tone="good">Nenhuma anomalia preditiva nas últimas 72 h</ToneTag>}
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {comps.map((c) => (
              <div key={c.key}>
                <div className="flex justify-between mb-1.5" style={{ fontSize: 12.5 }}>
                  <span style={{ color: 'var(--p-text1)' }}>{c.name}</span>
                  <span className="p-mono" style={{ fontSize: 11, color: c.life < 0.12 ? 'var(--st-serious)' : 'var(--p-text2)' }}>{Math.round(c.remaining)} h restantes</span>
                </div>
                <Meter value={c.life * 100} tone={c.life < 0.12 ? 'serious' : c.life < 0.3 ? 'warning' : 'good'} />
              </div>
            ))}
          </div>
        </Section>

        {/* negócio */}
        <Section title="Contrato, proprietário e resultado · 30 dias">
          <div className="grid grid-cols-2 gap-2">
            <Info icon={Building2} k="Proprietário" v={owner.name} />
            <Info icon={FileText} k="Contrato" v={contract ? `${contract.id} · ${contract.client}` : 'Sem contrato'} />
            <Info icon={IdCard} k="Operador" v={op ? `${op.name} · ${op.badge}` : 'Nenhum crachá ativo'} warn={!op} />
            <Info icon={MapPin} k="Local" v={u.siteInfo.name} />
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3">
            <Money k="Receita bruta" v={fmt.brlK(eco.gross)} />
            <Money k="Líquido ao dono" v={fmt.brlK(eco.net)} />
            <Money k="Utilização" v={fmt.pct(eco.utilization)} />
          </div>
          <div className="mt-3"><Sparkline data={eco.series} w={500} h={46} fluid /></div>
        </Section>

        {/* eventos */}
        <Section title="Eventos recentes" last>
          {events.length ? events.map((e) => (
            <div key={e.id} className="flex gap-3 py-2" style={{ borderBottom: '1px solid var(--p-line)' }}>
              <span className="p-mono shrink-0" style={{ fontSize: 11, color: 'var(--p-text3)', width: 58 }}>{e.t}</span>
              <ToneTag tone={e.level}>{e.msg}</ToneTag>
            </div>
          )) : <span style={{ fontSize: 13, color: 'var(--p-text2)' }}>Sem eventos de segurança para este ativo hoje.</span>}
        </Section>
      </aside>
    </div>
  )
}

function Section({ title, children, last }) {
  return (
    <section className="px-6 pt-6" style={{ paddingBottom: last ? 32 : 0 }}>
      <h3 className="p-label mb-3">{title}</h3>
      {children}
    </section>
  )
}

function CmdBtn({ icon: Icon, label, onClick, danger, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} className="p-focus flex flex-col items-center gap-1.5" style={{ background: 'none', border: 'none', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.4 : 1, color: 'var(--p-text1)' }}>
      <span
        className="flex items-center justify-center"
        style={{
          width: 52, height: 52, borderRadius: 26,
          background: danger ? 'rgba(229,72,77,0.12)' : 'rgba(255,255,255,0.05)',
          border: `1px solid ${danger ? 'rgba(229,72,77,0.45)' : 'var(--p-line2)'}`,
          transition: 'background .15s ease, transform .12s ease',
        }}
        onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.92)' }}
        onMouseUp={(e) => { e.currentTarget.style.transform = 'none' }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'none' }}
      >
        <Icon size={19} color={danger ? '#ff8f92' : 'var(--p-text0)'} />
      </span>
      <span style={{ fontSize: 10.5 }}>{label}</span>
    </button>
  )
}

function SparkCard({ label, data, color }) {
  return (
    <div className="p-panel px-3 py-2">
      <div className="p-label" style={{ fontSize: 8.5, marginBottom: 4 }}>{label}</div>
      <Sparkline data={data} color={color} w={130} h={30} fluid />
    </div>
  )
}

function Readout({ icon: Icon, k, v, u, warn }) {
  return (
    <div className="p-panel px-3 py-2.5" style={warn ? { borderColor: 'rgba(251,179,21,0.4)' } : undefined}>
      <div className="flex items-center gap-1.5 p-label" style={{ fontSize: 8.5 }}><Icon size={11} color={warn ? 'var(--st-warning)' : 'var(--p-text3)'} />{k}</div>
      <div className="p-num mt-1" style={{ fontSize: 19 }}>{v}<span style={{ fontSize: 11, color: 'var(--p-text2)', marginLeft: 3 }}>{u}</span></div>
    </div>
  )
}

function Info({ icon: Icon, k, v, warn }) {
  return (
    <div className="p-panel px-3 py-2.5 min-w-0">
      <div className="flex items-center gap-1.5 p-label" style={{ fontSize: 8.5 }}><Icon size={11} />{k}</div>
      <div className="truncate mt-1" style={{ fontSize: 13, color: warn ? 'var(--st-serious)' : 'var(--p-text0)' }}>{v}</div>
    </div>
  )
}

function Money({ k, v }) {
  return (
    <div className="p-panel px-3 py-2.5">
      <div className="p-label" style={{ fontSize: 8.5 }}>{k}</div>
      <div className="p-num mt-1" style={{ fontSize: 20 }}>{v}</div>
    </div>
  )
}
