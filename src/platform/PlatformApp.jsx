import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  LayoutDashboard, Truck, Map as MapIcon, Wrench, CircleDollarSign, Users, ShieldCheck, Sparkles,
  Search, Bell, Wifi, ArrowLeft, OctagonAlert, X, CheckCircle2, AlertTriangle, Command, CornerDownLeft, Lock,
} from 'lucide-react'
import { TGSymbol } from '../components/Logo'
import { LiveProvider, useLive } from './store'
import { ShellCtx, VIEWS, VIEW_SUB, useShell as useShellSafe } from './shell'
import { TONE } from './ui'
import UnitDrawer from './UnitDrawer'
import Overview from './views/Overview'

const Fleet = lazy(() => import('./views/Fleet'))
const MapView = lazy(() => import('./views/MapView'))
const Maintenance = lazy(() => import('./views/Maintenance'))
const Revenue = lazy(() => import('./views/Revenue'))
const Owners = lazy(() => import('./views/Owners'))
const Security = lazy(() => import('./views/Security'))
const Intelligence = lazy(() => import('./views/Intelligence'))

const ICONS = {
  'visao-geral': LayoutDashboard,
  frota: Truck,
  mapa: MapIcon,
  manutencao: Wrench,
  receita: CircleDollarSign,
  proprietarios: Users,
  seguranca: ShieldCheck,
  inteligencia: Sparkles,
}

const COMPONENTS = {
  'visao-geral': Overview,
  frota: Fleet,
  mapa: MapView,
  manutencao: Maintenance,
  receita: Revenue,
  proprietarios: Owners,
  seguranca: Security,
  inteligencia: Intelligence,
}

function readHash() {
  const id = window.location.hash.replace(/^#\/?/, '').split('?')[0]
  return VIEWS.some((v) => v.id === id) ? id : 'visao-geral'
}

export default function PlatformApp() {
  return (
    <LiveProvider>
      <Shell />
    </LiveProvider>
  )
}

function Shell() {
  const live = useLive()
  const [view, setView] = useState(readHash)
  const [unit, setUnit] = useState(null)
  const [palette, setPalette] = useState(false)
  const [mapFocus, setMapFocus] = useState(null)
  const mainRef = useRef(null)

  useEffect(() => {
    const onHash = () => setView(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p) }
      if (e.key === 'Escape') { setPalette(false); setUnit(null) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = useCallback((id, opts = {}) => {
    window.location.hash = `/${id}`
    setView(id)
    if (opts.focus) setMapFocus({ id: opts.focus, n: Math.random() })
    mainRef.current?.scrollTo({ top: 0 })
  }, [])

  const shell = useMemo(() => ({ go, openUnit: setUnit, selectedUnit: unit, mapFocus }), [go, unit, mapFocus])
  const View = COMPONENTS[view]
  const viewMeta = VIEWS.find((v) => v.id === view)
  const critical = live.securityEvents.filter((e) => e.level === 'critical').length + live.fleet.filter((u) => u.status === 'alerta').length
  const online = live.fleet.filter((u) => u.status !== 'manutencao').length

  return (
    <ShellCtx.Provider value={shell}>
      <div className="h-full flex flex-col" style={{ background: 'var(--p-bg)' }}>
        <DemoStrip />
        <div className="flex-1 flex min-h-0">
          {/* ───── sidebar ───── */}
          <aside className="hidden lg:flex flex-col w-[232px] shrink-0 border-r" style={{ borderColor: 'var(--p-line)', background: 'var(--p-bg2)' }}>
            <div className="h-[68px] flex items-center gap-3 px-5 border-b" style={{ borderColor: 'var(--p-line)' }}>
              <TGSymbol size={34} />
              <div className="leading-none">
                <div className="p-num" style={{ fontSize: 17, letterSpacing: '0.04em' }}>TG<span style={{ color: 'var(--p-green)' }}>//</span>OS</div>
                <div className="p-label" style={{ fontSize: 8.5, marginTop: 4 }}>Central de comando</div>
              </div>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-0.5" aria-label="Módulos">
              {VIEWS.map((v) => {
                const Icon = ICONS[v.id]
                const active = v.id === view
                const badge = v.id === 'seguranca' && live.activeBreach ? '!' : v.id === 'manutencao' ? 3 : null
                return (
                  <button
                    key={v.id}
                    onClick={() => go(v.id)}
                    aria-current={active ? 'page' : undefined}
                    className="p-focus flex items-center gap-3 h-10 px-3 rounded-[10px] text-left"
                    style={{
                      background: active ? 'rgba(255,255,255,0.07)' : 'transparent',
                      color: active ? 'var(--p-text0)' : 'var(--p-text2)',
                      fontSize: 14, fontWeight: active ? 600 : 500, border: 'none', cursor: 'pointer',
                      transition: 'background .15s ease, color .15s ease',
                    }}
                  >
                    <Icon size={17} color={active ? 'var(--p-green)' : 'currentColor'} />
                    <span className="flex-1">{v.label}</span>
                    {badge != null && (
                      <span className="p-mono flex items-center justify-center" style={{ minWidth: 18, height: 18, borderRadius: 9, fontSize: 10, background: badge === '!' ? 'var(--st-critical)' : 'rgba(255,255,255,0.08)', color: badge === '!' ? '#fff' : 'var(--p-text1)' }}>{badge}</span>
                    )}
                  </button>
                )
              })}
            </nav>
            <div className="p-4 border-t flex flex-col gap-3" style={{ borderColor: 'var(--p-line)' }}>
              <div className="p-panel px-3 py-3">
                <div className="flex items-center justify-between">
                  <span className="p-label" style={{ fontSize: 9 }}>Rede IoT</span>
                  <span className="flex items-center gap-1.5" style={{ fontSize: 11, color: 'var(--p-text1)' }}><span className="p-blink" style={{ width: 6, height: 6, borderRadius: 6, background: 'var(--st-good)' }} />MQTT/TLS</span>
                </div>
                <div className="p-num mt-1.5" style={{ fontSize: 22 }}>{online}<span style={{ color: 'var(--p-text3)', fontSize: 15 }}>/{live.fleet.length}</span></div>
                <div style={{ fontSize: 11, color: 'var(--p-text2)' }}>ativos transmitindo · 1 Hz</div>
              </div>
              <a href="/" className="p-focus flex items-center gap-2 px-2" style={{ fontSize: 12.5, color: 'var(--p-text2)', textDecoration: 'none' }}>
                <ArrowLeft size={14} /> Voltar ao site
              </a>
            </div>
          </aside>

          {/* ───── conteúdo ───── */}
          <div className="flex-1 flex flex-col min-w-0">
            <header className="h-[68px] shrink-0 flex items-center gap-3 px-4 lg:px-7 border-b" style={{ borderColor: 'var(--p-line)', background: 'rgba(7,8,7,0.85)', backdropFilter: 'blur(14px)' }}>
              <div className="lg:hidden"><TGSymbol size={28} /></div>
              <div className="min-w-0 flex-1">
                <h1 className="p-num truncate" style={{ fontSize: 24, lineHeight: 1.05 }}>{viewMeta.label}</h1>
                <p className="truncate hidden sm:block" style={{ fontSize: 12.5, color: 'var(--p-text2)' }}>{VIEW_SUB[view]}</p>
              </div>
              <button onClick={() => setPalette(true)} className="p-btn hidden md:inline-flex" style={{ width: 240, justifyContent: 'flex-start', color: 'var(--p-text2)' }}>
                <Search size={14} /> <span className="flex-1 text-left">Buscar ativo, módulo…</span>
                <kbd className="p-mono" style={{ fontSize: 10, border: '1px solid var(--p-line2)', borderRadius: 5, padding: '1px 5px' }}>⌘K</kbd>
              </button>
              <button onClick={() => setPalette(true)} className="p-btn md:hidden" aria-label="Buscar" style={{ width: 36, padding: 0 }}><Search size={15} /></button>
              <LiveClock now={live.now} />
              <button className="p-btn relative" aria-label={`${critical} alertas críticos`} style={{ width: 36, padding: 0 }} onClick={() => go('seguranca')}>
                <Bell size={15} />
                {critical > 0 && <span className="absolute -top-1 -right-1 p-mono flex items-center justify-center" style={{ minWidth: 17, height: 17, borderRadius: 9, background: 'var(--st-critical)', fontSize: 9.5, color: '#fff' }}>{critical}</span>}
              </button>
              <span className="hidden sm:flex items-center justify-center p-num" style={{ width: 34, height: 34, borderRadius: 11, background: 'linear-gradient(135deg, #2d6b2d, #4caf50)', fontSize: 14, color: '#06120a' }} title="Gestor de frota (demo)">GF</span>
            </header>

            {live.activeBreach && <BreachBanner onMap={() => go('mapa', { focus: 'PRT' })} onUnit={() => setUnit(live.incidentId)} />}

            <main ref={mainRef} className="flex-1 overflow-y-auto pb-24 lg:pb-10">
              <div className="max-w-[1480px] mx-auto px-4 lg:px-7 py-5 lg:py-7 p-in" key={view}>
                <Suspense fallback={<div className="p-label py-20 text-center">Carregando módulo…</div>}>
                  <View />
                </Suspense>
              </div>
            </main>
          </div>
        </div>

        {/* ───── navegação mobile ───── */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 flex overflow-x-auto border-t" style={{ background: 'rgba(10,12,11,0.94)', borderColor: 'var(--p-line)', backdropFilter: 'blur(14px)', paddingBottom: 'env(safe-area-inset-bottom)' }} aria-label="Módulos">
          {VIEWS.map((v) => {
            const Icon = ICONS[v.id]
            const active = v.id === view
            return (
              <button key={v.id} onClick={() => go(v.id)} className="flex-1 min-w-[64px] flex flex-col items-center justify-center gap-1 h-[60px]" style={{ background: 'none', border: 'none', color: active ? 'var(--p-text0)' : 'var(--p-text3)', fontSize: 10.5 }}>
                <Icon size={18} color={active ? 'var(--p-green)' : 'currentColor'} />
                {v.short}
              </button>
            )
          })}
        </nav>

        {unit && <UnitDrawer id={unit} onClose={() => setUnit(null)} />}
        {palette && <Palette onClose={() => setPalette(false)} />}
        <Toasts />
      </div>
    </ShellCtx.Provider>
  )
}

function DemoStrip() {
  return (
    <div className="shrink-0 flex items-center justify-center gap-2 px-3 text-center" style={{ height: 26, background: 'linear-gradient(90deg, rgba(76,175,80,0.08), rgba(76,175,80,0.16), rgba(76,175,80,0.08))', borderBottom: '1px solid rgba(76,175,80,0.2)' }}>
      <span className="p-mono truncate" style={{ fontSize: 9.5, letterSpacing: '0.16em', color: 'var(--p-text1)' }}>
        AMBIENTE DE DEMONSTRAÇÃO · DADOS, CLIENTES E PROPRIETÁRIOS SIMULADOS
      </span>
    </div>
  )
}

function LiveClock({ now }) {
  const d = new Date(now)
  return (
    <div className="hidden xl:flex flex-col items-end leading-none mr-1">
      <span className="p-num" style={{ fontSize: 17 }}>{d.toLocaleTimeString('pt-BR')}</span>
      <span className="flex items-center gap-1.5 mt-1" style={{ fontSize: 10.5, color: 'var(--p-text2)' }}>
        <Wifi size={11} color="var(--st-good)" /> ao vivo · 4G/LTE
      </span>
    </div>
  )
}

function BreachBanner({ onMap, onUnit }) {
  const live = useLive()
  return (
    <div role="alert" className="shrink-0 flex flex-wrap items-center gap-3 px-4 lg:px-7 py-2.5 p-in" style={{ background: 'linear-gradient(90deg, rgba(229,72,77,0.22), rgba(229,72,77,0.08))', borderBottom: '1px solid rgba(229,72,77,0.45)' }}>
      <OctagonAlert size={18} color="var(--st-critical)" className="p-blink" />
      <div className="flex-1 min-w-[220px]" style={{ fontSize: 13.5 }}>
        <strong>Violação de geocerca · {live.incidentId}</strong>
        <span style={{ color: 'var(--p-text1)' }}> — deslocamento fora do Porto Industrial desde {live.breachTime}, sem crachá RFID, fora da janela operacional.</span>
      </div>
      <div className="flex gap-2">
        <button className="p-btn" style={{ height: 32 }} onClick={onMap}>Ver no mapa</button>
        <button className="p-btn" style={{ height: 32 }} onClick={onUnit}>Detalhes</button>
        <button className="p-btn p-btn-danger" style={{ height: 32 }} onClick={() => live.immobilize(live.incidentId)}><Lock size={13} /> Imobilizar agora</button>
        <button className="p-btn" aria-label="Dispensar alerta" style={{ height: 32, width: 32, padding: 0 }} onClick={live.ackBreach}><X size={14} /></button>
      </div>
    </div>
  )
}

function Toasts() {
  const { toasts } = useLive()
  return (
    <div className="fixed right-4 bottom-20 lg:bottom-6 z-50 flex flex-col gap-2 items-end pointer-events-none" aria-live="polite">
      {toasts.map((t) => {
        const tone = TONE[t.tone] || TONE.good
        const Icon = t.tone === 'good' ? CheckCircle2 : AlertTriangle
        return (
          <div key={t.id} className="p-in flex items-start gap-3 pointer-events-auto" style={{ background: 'rgba(18,20,19,0.97)', border: '1px solid var(--p-line2)', borderRadius: 12, padding: '11px 14px', minWidth: 260, maxWidth: 360, boxShadow: '0 16px 40px rgba(0,0,0,0.55)' }}>
            <Icon size={16} color={tone.color} style={{ marginTop: 2 }} />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{t.msg}</div>
              {t.detail && <div style={{ fontSize: 12, color: 'var(--p-text2)', marginTop: 2 }}>{t.detail}</div>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Palette({ onClose }) {
  const live = useLive()
  const { go, openUnit } = useShellSafe()
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const items = useMemo(() => {
    const all = [
      ...VIEWS.map((v) => ({ kind: 'Módulo', id: v.id, label: v.label, sub: VIEW_SUB[v.id], run: () => go(v.id) })),
      ...live.fleet.map((u) => ({ kind: 'Ativo', id: u.id, label: u.id, sub: `${u.modelInfo.type} · ${u.siteInfo.name}`, run: () => openUnit(u.id) })),
    ]
    const s = q.trim().toLowerCase()
    return s ? all.filter((i) => `${i.label} ${i.sub}`.toLowerCase().includes(s)) : all
  }, [q, live.fleet, go, openUnit])
  const sel = Math.min(idx, Math.max(0, items.length - 1))

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-[12vh] px-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }} onClick={onClose}>
      <div className="p-in w-full max-w-[560px] overflow-hidden" style={{ background: '#111312', border: '1px solid var(--p-line2)', borderRadius: 16, boxShadow: '0 30px 80px rgba(0,0,0,0.6)' }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Busca rápida">
        <div className="flex items-center gap-3 px-4 h-14 border-b" style={{ borderColor: 'var(--p-line)' }}>
          <Command size={16} color="var(--p-text2)" />
          <input
            autoFocus
            value={q}
            onChange={(e) => { setQ(e.target.value); setIdx(0) }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(items.length - 1, i + 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)) }
              if (e.key === 'Enter' && items[sel]) { items[sel].run(); onClose() }
            }}
            placeholder="Buscar ativo (ex.: SAG-03), módulo ou local…"
            className="flex-1 bg-transparent outline-none"
            style={{ fontSize: 15, color: 'var(--p-text0)' }}
          />
          <kbd className="p-mono" style={{ fontSize: 10, color: 'var(--p-text3)' }}>ESC</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto py-2">
          {items.map((it, i) => (
            <li key={`${it.kind}-${it.id}`}>
              <button
                onMouseEnter={() => setIdx(i)}
                onClick={() => { it.run(); onClose() }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left"
                style={{ background: i === sel ? 'rgba(255,255,255,0.06)' : 'transparent', border: 'none', cursor: 'pointer', color: 'var(--p-text0)' }}
              >
                <span className="p-label" style={{ fontSize: 8.5, width: 52 }}>{it.kind}</span>
                <span className="flex-1 min-w-0">
                  <span style={{ fontSize: 14, fontWeight: 500 }}>{it.label}</span>
                  <span className="block truncate" style={{ fontSize: 12, color: 'var(--p-text2)' }}>{it.sub}</span>
                </span>
                {i === sel && <CornerDownLeft size={14} color="var(--p-text2)" />}
              </button>
            </li>
          ))}
          {!items.length && <li className="px-4 py-6 text-center" style={{ color: 'var(--p-text2)', fontSize: 13 }}>Nada encontrado para “{q}”.</li>}
        </ul>
      </div>
    </div>
  )
}

