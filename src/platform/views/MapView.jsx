import { useMemo, useState } from 'react'
import { History, Hexagon, Navigation, Play, Radio } from 'lucide-react'
import { useLive } from '../store'
import { useShell } from '../shell'
import { fleetState, STATUS_META, T0 } from '../engine'
import { SITES, toLatLon, fmtCoord } from '../data'
import { Panel, StatusPill, TONE } from '../ui'
import FleetMap from '../FleetMap'

export default function MapView() {
  const live = useLive()
  const { openUnit, mapFocus } = useShell()
  const [selected, setSelected] = useState(null)
  const [replay, setReplay] = useState(0) // segundos no passado
  const [site, setSite] = useState(mapFocus?.id ?? null)

  const tView = Math.max(0, live.t - replay)
  const fleet = useMemo(() => (replay ? fleetState(tView, live.ctx) : live.fleet), [replay, tView, live.ctx, live.fleet])
  const sel = fleet.find((u) => u.id === selected)

  const bySite = SITES.map((s) => ({ ...s, n: fleet.filter((u) => u.site === s.id).length, out: fleet.filter((u) => u.site === s.id && !u.inFence).length }))

  return (
    <div className="grid xl:grid-cols-[1fr_340px] gap-4 lg:gap-5">
      <div className="flex flex-col gap-4 min-w-0">
        <div className="p-panel p-2 relative">
          <FleetMap
            fleet={fleet}
            t={tView}
            ctx={live.ctx}
            selected={selected}
            onSelect={setSelected}
            height="min(68vh, 680px)"
            focusSite={site}
          />
          {replay > 0 && (
            <div className="absolute top-4 left-4 p-mono flex items-center gap-2 px-3 py-1.5" style={{ fontSize: 10.5, letterSpacing: '0.12em', background: 'rgba(51,140,237,0.18)', border: '1px solid rgba(51,140,237,0.5)', borderRadius: 8, color: 'var(--p-text0)' }}>
              <History size={12} /> REPLAY · −{Math.floor(replay / 60)}:{String(replay % 60).padStart(2, '0')}
            </div>
          )}
        </div>

        <div className="p-panel px-5 py-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 p-label"><History size={13} /> Reprodução de rota</div>
          <input
            type="range"
            min={0}
            max={Math.min(600, live.t - T0 + 90)}
            step={1}
            value={Math.min(replay, live.t)}
            onChange={(e) => setReplay(+e.target.value)}
            aria-label="Voltar no tempo"
            className="flex-1 min-w-[200px]"
            style={{ accentColor: 'var(--viz-2)', direction: 'rtl' }}
          />
          <span className="p-mono" style={{ fontSize: 11, color: 'var(--p-text2)', minWidth: 110 }}>{replay ? `há ${replay} s` : 'ao vivo'}</span>
          <button className="p-btn" onClick={() => setReplay(0)} disabled={!replay}><Play size={13} /> Ao vivo</button>
        </div>
      </div>

      <div className="flex flex-col gap-4 min-w-0">
        {sel ? (
          <Panel title="Ativo selecionado" icon={Navigation} action={<button className="p-btn" style={{ height: 28, fontSize: 12 }} onClick={() => setSelected(null)}>Limpar</button>}>
            <div className="flex items-center justify-between">
              <span className="p-num" style={{ fontSize: 24 }}>{sel.id}</span>
              <StatusPill status={sel.status} size="sm" />
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--p-text2)' }}>{sel.modelInfo.type} · {sel.siteInfo.name}</div>
            <div className="grid grid-cols-3 gap-2 mt-3">
              {[['Vel.', sel.speed, 'km/h'], ['Rumo', Math.round((sel.heading + 360) % 360), '°'], ['Sat.', sel.sats, '']].map(([k, v, u]) => (
                <div key={k} className="p-panel px-3 py-2"><div className="p-label" style={{ fontSize: 8.5 }}>{k}</div><div className="p-num" style={{ fontSize: 19 }}>{v}<span style={{ fontSize: 10.5, color: 'var(--p-text2)' }}> {u}</span></div></div>
              ))}
            </div>
            <div className="p-mono mt-3" style={{ fontSize: 10.5, color: 'var(--p-text2)' }}>{fmtCoord(toLatLon(...sel.pos))}</div>
            <div className="flex gap-2 mt-3">
              <button className="p-btn p-btn-primary flex-1" onClick={() => openUnit(sel.id)}>Abrir painel do ativo</button>
            </div>
          </Panel>
        ) : (
          <div className="p-panel px-5 py-4" style={{ fontSize: 13, color: 'var(--p-text2)' }}>
            Clique em um ativo no mapa para ver posição, rumo e rastro dos últimos 3 minutos. Arraste para mover, role para aproximar.
          </div>
        )}

        <Panel title="Geocercas por contrato" icon={Hexagon}>
          <ul className="flex flex-col">
            {bySite.map((s) => (
              <li key={s.id}>
                <button onClick={() => setSite(s.id)} className="w-full flex items-center justify-between gap-3 py-2.5 text-left p-row px-1" style={{ background: 'none', border: 'none', borderBottom: '1px solid var(--p-line)', cursor: 'pointer', color: 'inherit' }}>
                  <span className="min-w-0">
                    <span className="block truncate" style={{ fontSize: 13.5, color: 'var(--p-text0)' }}>{s.name}</span>
                    <span style={{ fontSize: 11.5, color: s.out ? 'var(--st-critical)' : 'var(--p-text3)' }}>{s.out ? `${s.out} ativo fora do perímetro` : s.client || 'Pátio e oficina'}</span>
                  </span>
                  <span className="p-num shrink-0" style={{ fontSize: 18 }}>{s.n}</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Ativos" icon={Radio}>
          <ul className="flex flex-col max-h-[320px] overflow-y-auto">
            {fleet.map((u) => (
              <li key={u.id}>
                <button onClick={() => setSelected(u.id)} className="w-full flex items-center gap-3 py-2 text-left p-row px-1" style={{ background: selected === u.id ? 'rgba(255,255,255,0.05)' : 'none', border: 'none', cursor: 'pointer', color: 'inherit', borderRadius: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 8, background: TONE[STATUS_META[u.status].tone].color }} />
                  <span className="flex-1 truncate" style={{ fontSize: 13 }}>{u.id}</span>
                  <span className="p-mono" style={{ fontSize: 10.5, color: 'var(--p-text3)' }}>{u.speed} km/h</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
