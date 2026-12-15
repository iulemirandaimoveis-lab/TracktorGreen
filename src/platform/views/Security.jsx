import { useState } from 'react'
import { ShieldAlert, Cctv, ListChecks, ScrollText, IdCard, Lock, Siren, PhoneCall, Camera, LockOpen, Check } from 'lucide-react'
import { useLive } from '../store'
import { useShell } from '../shell'
import { SECURITY_RULES, OPERATORS, CAMERAS, toLatLon, fmtCoord } from '../data'
import { Panel, Stat, ToneTag, StatusPill, Table } from '../ui'
import FleetMap from '../FleetMap'

const CAM_IMG = {
  PRT: '/equipamentos/sag600-jardim-640.webp',
  OBA: '/equipamentos/se35-cabine-640.webp',
  USN: '/equipamentos/sag600-campo-640.webp',
  BASE: '/equipamentos/sy1200-patio-640.webp',
}

export default function Security() {
  const live = useLive()
  const { openUnit } = useShell()
  const [called, setCalled] = useState(false)
  const inc = live.fleet.find((u) => u.id === live.incidentId)
  const incidentOpen = inc.status === 'alerta' || inc.status === 'bloqueado'
  const locked = live.fleet.filter((u) => u.immobilized).length
  const breaches = live.securityEvents.filter((e) => e.level === 'critical').length

  const steps = [
    { t: '03:41', label: 'Ignição sem crachá RFID', done: true },
    { t: '—', label: 'Saída da geocerca do Porto', done: inc.status === 'alerta' || inc.status === 'bloqueado' || !inc.inFence },
    { t: 'auto', label: 'Gestor e segurança notificados (push + SMS)', done: !inc.inFence },
    { t: '—', label: 'Imobilização remota', done: inc.immobilized },
    { t: '—', label: 'Equipe de pronta-resposta acionada', done: called },
  ]

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 lg:gap-4">
        <Stat label="Ativos protegidos" value={`${live.fleet.length}`} unit={`/ ${live.fleet.length}`} sub="rastreador + relé + bateria backup" />
        <Stat label="Eventos críticos hoje" value={breaches} sub={breaches ? 'violação de geocerca' : 'nenhum'} />
        <Stat label="Imobilizados agora" value={locked} sub="corte remoto de combustível" />
        <Stat label="Ignições sem RFID" value="1" sub="bloqueadas pela regra R3: 0" />
        <Stat label="Latência de comando" value="1,2" unit="s" sub="nuvem → módulo IoT (p95)" />
      </div>

      {incidentOpen && (
        <div className="p-panel overflow-hidden" style={{ borderColor: inc.status === 'alerta' ? 'rgba(229,72,77,0.55)' : 'rgba(241,138,89,0.5)' }}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3" style={{ background: inc.status === 'alerta' ? 'rgba(229,72,77,0.12)' : 'rgba(241,138,89,0.1)', borderBottom: '1px solid var(--p-line)' }}>
            <div className="flex items-center gap-3">
              <ShieldAlert size={18} color={inc.status === 'alerta' ? 'var(--st-critical)' : 'var(--st-serious)'} />
              <div>
                <div style={{ fontSize: 15, fontWeight: 600 }}>Incidente em andamento · {inc.id} · Porto Industrial</div>
                <div style={{ fontSize: 12.5, color: 'var(--p-text1)' }}>{inc.status === 'bloqueado' ? 'Ativo imobilizado. Aguardando recolhimento pela equipe de campo.' : 'Deslocamento não autorizado em direção à margem — possível tentativa de embarque.'}</div>
              </div>
            </div>
            <StatusPill status={inc.status} />
          </div>
          <div className="grid lg:grid-cols-[1.3fr_1fr]">
            <div className="p-3">
              <FleetMap fleet={live.fleet} t={live.t} ctx={live.ctx} selected={inc.id} height={320} interactive={false} lockOn lockZoom={360} />
              <div className="p-mono mt-2 px-1" style={{ fontSize: 10.5, color: 'var(--p-text2)' }}>{fmtCoord(toLatLon(...inc.pos))} · {inc.speed} km/h · rumo {Math.round((inc.heading + 360) % 360)}°</div>
            </div>
            <div className="p-5 flex flex-col gap-4" style={{ borderLeft: '1px solid var(--p-line)' }}>
              <ol className="flex flex-col gap-0">
                {steps.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className="flex items-center justify-center" style={{ width: 22, height: 22, borderRadius: 11, background: s.done ? 'var(--p-green)' : 'rgba(255,255,255,0.06)', border: s.done ? 'none' : '1px solid var(--p-line2)' }}>
                        {s.done && <Check size={13} color="#06120a" />}
                      </span>
                      {i < steps.length - 1 && <span style={{ width: 1, flex: 1, minHeight: 16, background: 'var(--p-line2)' }} />}
                    </div>
                    <div className="pb-3" style={{ fontSize: 13, color: s.done ? 'var(--p-text0)' : 'var(--p-text2)' }}>{s.label}</div>
                  </li>
                ))}
              </ol>
              <div className="grid grid-cols-2 gap-2">
                {inc.immobilized
                  ? <button className="p-btn" onClick={() => live.release(inc.id)}><LockOpen size={14} /> Liberar</button>
                  : <button className="p-btn p-btn-danger" onClick={() => live.immobilize(inc.id)}><Lock size={14} /> Imobilizar</button>}
                <button className="p-btn" onClick={() => live.command(inc.id, 'horn')}><Siren size={14} /> Sirene</button>
                <button className="p-btn" onClick={() => live.command(inc.id, 'cam')}><Camera size={14} /> Capturar imagem</button>
                <button className="p-btn" disabled={called} onClick={() => { setCalled(true); live.log('serious', inc.id, 'Equipe de pronta-resposta acionada — ETA 14 min'); live.toast('Pronta-resposta acionada', 'serious', 'ETA 14 min · protocolo #SR-0921') }}><PhoneCall size={14} /> {called ? 'Acionada' : 'Pronta-resposta'}</button>
              </div>
              <button className="p-btn" onClick={() => openUnit(inc.id)}>Abrir telemetria do ativo</button>
            </div>
          </div>
        </div>
      )}

      <Panel title="Câmeras dos canteiros · feed simulado" icon={Cctv}>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {CAMERAS.map((c) => {
            const motion = c.site === 'PRT' && inc.status === 'alerta'
            return (
              <div key={c.id} className="relative overflow-hidden p-scan" style={{ borderRadius: 12, aspectRatio: '16 / 10', background: '#000', border: `1px solid ${motion ? 'var(--st-critical)' : 'var(--p-line)'}` }}>
                <img src={CAM_IMG[c.site]} alt="" className="absolute inset-0 w-full h-full" style={{ objectFit: 'cover', filter: 'grayscale(1) contrast(1.25) brightness(0.55)' }} />
                <div className="absolute inset-0 p-noise" style={{ opacity: 0.5, mixBlendMode: 'overlay' }} />
                <div className="absolute top-2 left-2 right-2 flex justify-between p-mono" style={{ fontSize: 9.5, color: 'rgba(255,255,255,0.85)', textShadow: '0 1px 2px #000' }}>
                  <span className="flex items-center gap-1.5"><span className="p-blink" style={{ width: 6, height: 6, borderRadius: 6, background: '#e5484d' }} />REC · {c.id}</span>
                  <span>{new Date(live.now).toLocaleTimeString('pt-BR')}</span>
                </div>
                <div className="absolute bottom-2 left-2 right-2 flex justify-between items-end">
                  <span style={{ fontSize: 12, color: '#fff', textShadow: '0 1px 3px #000' }}>{c.label}</span>
                  {motion && <span className="p-mono p-blink" style={{ fontSize: 9.5, padding: '2px 6px', borderRadius: 4, background: 'var(--st-critical)', color: '#fff' }}>MOVIMENTO</span>}
                </div>
                {motion && <div className="absolute" style={{ left: '38%', top: '34%', width: '24%', height: '30%', border: '1.5px solid var(--st-critical)', borderRadius: 4 }} />}
              </div>
            )
          })}
        </div>
      </Panel>

      <div className="grid xl:grid-cols-2 gap-4 lg:gap-5">
        <Panel title="Regras de proteção" icon={ListChecks}>
          <ul className="flex flex-col">
            {SECURITY_RULES.map((r) => {
              const on = live.rules[r.id]
              return (
                <li key={r.id} className="flex items-center justify-between gap-4 py-3" style={{ borderBottom: '1px solid var(--p-line)' }}>
                  <div className="min-w-0">
                    <div style={{ fontSize: 13.5, color: 'var(--p-text0)' }}><span className="p-mono" style={{ fontSize: 10.5, color: 'var(--p-text3)', marginRight: 8 }}>{r.id}</span>{r.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--p-text2)' }}>{r.desc}</div>
                  </div>
                  <button
                    role="switch"
                    aria-checked={on}
                    aria-label={r.name}
                    onClick={() => live.toggleRule(r.id)}
                    className="p-focus shrink-0"
                    style={{ width: 44, height: 26, borderRadius: 13, border: 'none', cursor: 'pointer', position: 'relative', background: on ? 'var(--p-green)' : 'rgba(255,255,255,0.12)', transition: 'background .2s ease' }}
                  >
                    <span style={{ position: 'absolute', top: 3, left: on ? 21 : 3, width: 20, height: 20, borderRadius: 10, background: '#fff', transition: 'left .2s ease' }} />
                  </button>
                </li>
              )
            })}
          </ul>
        </Panel>

        <Panel title="Trilha de auditoria" icon={ScrollText}>
          <ul className="flex flex-col max-h-[420px] overflow-y-auto">
            {live.securityEvents.map((e) => (
              <li key={e.id} className="flex gap-3 py-2.5 p-in" style={{ borderBottom: '1px solid var(--p-line)' }}>
                <span className="p-mono shrink-0" style={{ fontSize: 10.5, color: 'var(--p-text3)', width: 60 }}>{e.t}</span>
                <div className="min-w-0 flex-1">
                  <ToneTag tone={e.level}><span style={{ color: 'var(--p-text0)' }}>{e.unit}</span>&nbsp;· {e.msg}</ToneTag>
                  <div style={{ fontSize: 11, color: 'var(--p-text3)', marginTop: 2, paddingLeft: 19 }}>{e.actor || 'Sistema'}</div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Controle de acesso · operadores habilitados" icon={IdCard}>
        <Table
          rowKey={(r) => r.id}
          rows={OPERATORS.map((o) => ({ ...o, unit: live.fleet.find((u) => u.op === o.id && u.status !== 'manutencao') }))}
          columns={[
            { key: 'name', label: 'Operador', render: (r) => <span style={{ color: 'var(--p-text0)' }}>{r.name}</span> },
            { key: 'id', label: 'Matrícula' },
            { key: 'badge', label: 'Crachá', render: (r) => <span className="p-mono" style={{ fontSize: 11.5 }}>{r.badge}</span> },
            { key: 'cert', label: 'Habilitações' },
            { key: 'unit', label: 'Ativo em uso', render: (r) => (r.unit ? r.unit.id : '—') },
            { key: 'st', label: 'Situação', render: (r) => (r.unit ? <StatusPill status={r.unit.status} size="sm" /> : <span style={{ color: 'var(--p-text3)' }}>Fora de turno</span>) },
          ]}
        />
      </Panel>
    </div>
  )
}
