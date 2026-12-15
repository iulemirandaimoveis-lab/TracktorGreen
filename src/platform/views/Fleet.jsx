import { useMemo, useState } from 'react'
import { LayoutGrid, List, Search, Fuel, Thermometer, Timer, HeartPulse, Signal, MapPin } from 'lucide-react'
import { useLive } from '../store'
import { useShell } from '../shell'
import { fmt } from '../engine'
import { MODELS, OWNER_BY_ID } from '../data'
import { StatusPill, Segmented, Meter, Table } from '../ui'

const STATUS_FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'operando', label: 'Operando' },
  { value: 'ocioso', label: 'Ociosos' },
  { value: 'manutencao', label: 'Manutenção' },
  { value: 'risk', label: 'Alertas' },
]

const healthTone = (h) => (h < 70 ? 'serious' : h < 85 ? 'warning' : 'good')

export default function Fleet() {
  const { fleet } = useLive()
  const { openUnit } = useShell()
  const [status, setStatus] = useState('all')
  const [model, setModel] = useState('all')
  const [q, setQ] = useState('')
  const [mode, setMode] = useState('cards')

  const list = useMemo(() => fleet.filter((u) => {
    if (status === 'risk' && !(u.status === 'alerta' || u.status === 'bloqueado')) return false
    if (status !== 'all' && status !== 'risk' && u.status !== status) return false
    if (model !== 'all' && u.model !== model) return false
    const s = q.trim().toLowerCase()
    if (s && !`${u.id} ${u.modelInfo.type} ${u.siteInfo.name} ${OWNER_BY_ID[u.owner].name}`.toLowerCase().includes(s)) return false
    return true
  }), [fleet, status, model, q])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented options={STATUS_FILTERS} value={status} onChange={setStatus} />
        <Segmented options={[{ value: 'all', label: 'Todos os modelos' }, ...Object.keys(MODELS).map((m) => ({ value: m, label: m }))]} value={model} onChange={setModel} />
        <label className="flex items-center gap-2 px-3 h-[36px] flex-1 min-w-[180px] max-w-[320px]" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--p-line)', borderRadius: 10 }}>
          <Search size={14} color="var(--p-text2)" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ativo, local, proprietário…" className="bg-transparent outline-none flex-1" style={{ fontSize: 13, color: 'var(--p-text0)' }} />
        </label>
        <div className="ml-auto">
          <Segmented options={[{ value: 'cards', label: <LayoutGrid size={14} /> }, { value: 'table', label: <List size={14} /> }]} value={mode} onChange={setMode} />
        </div>
      </div>

      <div style={{ fontSize: 12.5, color: 'var(--p-text2)' }}>{list.length} de {fleet.length} ativos</div>

      {mode === 'cards' ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {list.map((u) => <UnitCard key={u.id} u={u} onOpen={() => openUnit(u.id)} />)}
        </div>
      ) : (
        <div className="p-panel">
          <Table
            rowKey={(r) => r.id}
            rows={list}
            onRowClick={(r) => openUnit(r.id)}
            columns={[
              { key: 'id', label: 'Ativo', render: (r) => <span className="p-num" style={{ fontSize: 15, color: 'var(--p-text0)' }}>{r.id}</span> },
              { key: 'model', label: 'Modelo', render: (r) => r.modelInfo.type },
              { key: 'status', label: 'Status', render: (r) => <StatusPill status={r.status} size="sm" /> },
              { key: 'site', label: 'Local', render: (r) => r.siteInfo.name },
              { key: 'owner', label: 'Proprietário', render: (r) => OWNER_BY_ID[r.owner].name },
              { key: 'fuel', label: 'Comb.', align: 'right', render: (r) => `${r.fuel}%` },
              { key: 'temp', label: 'Motor', align: 'right', render: (r) => `${r.engineTemp} °C` },
              { key: 'rpm', label: 'RPM', align: 'right', render: (r) => fmt.n0(r.rpm) },
              { key: 'hours', label: 'Horímetro', align: 'right', render: (r) => `${fmt.n1(r.hours)} h` },
              { key: 'health', label: 'Saúde', align: 'right', render: (r) => <span style={{ color: r.health < 70 ? 'var(--st-serious)' : 'inherit' }}>{r.health}</span> },
              { key: 'sig', label: 'LTE', align: 'right', render: (r) => `${r.signal} dBm` },
            ]}
          />
        </div>
      )}
    </div>
  )
}

function UnitCard({ u, onOpen }) {
  const m = u.modelInfo
  const owner = OWNER_BY_ID[u.owner]
  const alarm = u.status === 'alerta'
  return (
    <button
      onClick={onOpen}
      className="p-panel p-focus text-left overflow-hidden flex flex-col group"
      style={{ cursor: 'pointer', borderColor: alarm ? 'rgba(229,72,77,0.55)' : undefined, transition: 'transform .2s ease, border-color .2s ease', color: 'inherit' }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)' }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'none' }}
    >
      <div className="relative" style={{ height: 150, background: m.studio ? 'radial-gradient(ellipse at 50% 65%, #e4e6e3 0%, #a9aea8 80%)' : '#151515' }}>
        <img src={m.photo} alt="" loading="lazy" className="absolute inset-0 w-full h-full" style={{ objectFit: m.studio ? 'contain' : 'cover', padding: m.studio ? 10 : 0, mixBlendMode: m.studio ? 'multiply' : 'normal' }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 35%, rgba(11,13,12,0.85) 100%)' }} />
        <div className="absolute top-3 left-3"><StatusPill status={u.status} size="sm" /></div>
        <div className="absolute top-3 right-3 flex items-center gap-1 p-mono" style={{ fontSize: 10, color: '#fff', textShadow: '0 1px 3px #000' }}><Signal size={11} />{u.signal}</div>
        <div className="absolute left-4 bottom-3">
          <div className="p-num" style={{ fontSize: 22, color: '#fff', lineHeight: 1 }}>{u.id}</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>{m.type}</div>
        </div>
      </div>
      <div className="px-4 pt-3 pb-4 flex flex-col gap-3">
        <div className="flex items-center gap-1.5 truncate" style={{ fontSize: 12.5, color: alarm ? 'var(--st-critical)' : 'var(--p-text2)' }}>
          <MapPin size={12} /> {u.siteInfo.name}{alarm ? ' · fora da geocerca' : ''}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Mini icon={Thermometer} v={u.engineTemp} u="°C" warn={u.engineTemp > 92} />
          <Mini icon={Timer} v={fmt.n0(u.hours)} u="h" />
          <Mini icon={HeartPulse} v={u.health} u="/100" warn={u.health < 70} />
        </div>
        <div>
          <div className="flex justify-between mb-1.5" style={{ fontSize: 11.5, color: 'var(--p-text2)' }}>
            <span className="flex items-center gap-1.5"><Fuel size={12} />Combustível</span>
            <span className="p-mono" style={{ fontSize: 11 }}>{u.fuel}%</span>
          </div>
          <Meter value={u.fuel} tone={u.fuel < 25 ? 'warning' : 'good'} height={5} />
        </div>
        <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid var(--p-line)', fontSize: 12 }}>
          <span style={{ color: 'var(--p-text2)' }}>{owner.name}</span>
          <span className="p-mono" style={{ fontSize: 10.5, color: 'var(--p-text3)' }}>saúde {healthTone(u.health) === 'good' ? 'ok' : 'atenção'}</span>
        </div>
      </div>
    </button>
  )
}

function Mini({ icon: Icon, v, u, warn }) {
  return (
    <div className="flex flex-col gap-0.5">
      <Icon size={13} color={warn ? 'var(--st-serious)' : 'var(--p-text3)'} />
      <span className="p-num" style={{ fontSize: 18, color: warn ? 'var(--st-serious)' : 'var(--p-text0)' }}>{v}<span style={{ fontSize: 10.5, color: 'var(--p-text2)', marginLeft: 2 }}>{u}</span></span>
    </div>
  )
}
