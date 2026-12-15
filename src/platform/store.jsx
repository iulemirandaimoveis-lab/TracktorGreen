/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fleetState, BREACH_T, T0 } from './engine'
import { SECURITY_EVENTS_SEED, SECURITY_RULES, UNITS } from './data'

const LiveCtx = createContext(null)

const hhmm = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

const INCIDENT_UNIT = UNITS.find((u) => u.mode === 'incident').id

/**
 * Estado global da demo: relógio de simulação (1 tick/s, pausa com a aba oculta),
 * comandos remotos, imobilização, log de auditoria e notificações.
 */
export function LiveProvider({ children }) {
  const [clock, setClock] = useState(() => ({ t: T0, now: Date.now(), start: Date.now() }))
  const [immobilized, setImmobilized] = useState({})
  const [pausedTotal, setPausedTotal] = useState({})
  const [audit, setAudit] = useState([])
  const [toasts, setToasts] = useState([])
  const [ackBreach, setAckBreach] = useState(false)
  const [rules, setRules] = useState(() => Object.fromEntries(SECURITY_RULES.map((r) => [r.id, r.on])))

  useEffect(() => {
    let id = null
    const start = () => {
      if (id) return
      id = setInterval(() => setClock((c) => ({ ...c, t: c.t + 1, now: Date.now() })), 1000)
    }
    const stop = () => { clearInterval(id); id = null }
    const onVis = () => (document.hidden ? stop() : start())
    start()
    document.addEventListener('visibilitychange', onVis)
    return () => { stop(); document.removeEventListener('visibilitychange', onVis) }
  }, [])

  const { t } = clock
  const ctx = useMemo(() => ({ immobilized, pausedTotal }), [immobilized, pausedTotal])
  const fleet = useMemo(() => fleetState(t, ctx), [t, ctx])

  const toast = useCallback((msg, tone = 'good', detail) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((ts) => [...ts.slice(-3), { id, msg, tone, detail }])
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 4200)
  }, [])

  const log = useCallback((level, unit, msg, actor = 'Gestor · você') => {
    setAudit((a) => [{ id: Math.random().toString(36).slice(2), t: hhmm(new Date()), level, unit, msg, actor }, ...a].slice(0, 60))
  }, [])

  const immobilize = useCallback((id) => {
    setImmobilized((m) => (m[id] != null ? m : { ...m, [id]: clock.t }))
    log('serious', id, 'Imobilização remota executada — relé de combustível aberto, rotação reduzida até parada total')
    toast(`${id} imobilizado`, 'serious', 'Comando confirmado pelo módulo IoT em 1,2 s')
    if (id === INCIDENT_UNIT) setAckBreach(true)
  }, [clock.t, log, toast])

  const release = useCallback((id) => {
    const since = immobilized[id]
    if (since == null) return
    setPausedTotal((p) => ({ ...p, [id]: (p[id] || 0) + Math.max(0, clock.t - since) }))
    setImmobilized((m) => {
      const next = { ...m }
      delete next[id]
      return next
    })
    log('good', id, 'Imobilização liberada com autenticação em dois fatores')
    toast(`${id} liberado`, 'good', 'Ignição habilitada para crachá autorizado')
  }, [immobilized, clock.t, log, toast])

  const command = useCallback((id, cmd) => {
    const map = {
      horn: ['Sirene e giroflex acionados por 10 s', 'Sinal sonoro enviado'],
      locate: ['Posição GNSS solicitada — fix RTK em 0,8 s', 'Localização atualizada'],
      cam: ['Captura de câmera solicitada', 'Imagem anexada ao registro'],
      eco: ['Perfil de motor alterado para ECO (−12% consumo)', 'Modo ECO ativo'],
      fence: ['Geocerca do contrato reenviada ao módulo', 'Geocerca sincronizada'],
      diag: ['Diagnóstico remoto completo — 0 códigos de falha ativos', 'Diagnóstico concluído'],
    }
    const [msg, short] = map[cmd] || ['Comando enviado', 'Comando enviado']
    log('neutral', id, msg)
    toast(`${id} · ${short}`, 'good')
  }, [log, toast])

  // eventos de segurança: semente + violação derivada do tempo + auditoria
  const breachHappened = t >= BREACH_T && !(immobilized[INCIDENT_UNIT] != null && immobilized[INCIDENT_UNIT] < BREACH_T)
  const breachTime = hhmm(new Date(clock.start + (BREACH_T - T0) * 1000))
  const securityEvents = useMemo(() => {
    const derived = breachHappened
      ? [{ id: 'breach', t: breachTime, level: 'critical', unit: INCIDENT_UNIT, msg: 'Saída da geocerca do Porto Industrial detectada ao vivo — deslocamento em direção à margem' }]
      : []
    const seed = SECURITY_EVENTS_SEED.map((e, i) => ({ ...e, id: `s${i}`, actor: 'Sistema' }))
    return [...audit, ...derived, ...seed]
  }, [audit, breachHappened, breachTime])

  const incident = fleet.find((u) => u.id === INCIDENT_UNIT)
  const activeBreach = incident.status === 'alerta' && !ackBreach

  const value = {
    t, now: clock.now, fleet, ctx,
    immobilize, release, command, toast, log,
    audit, securityEvents, toasts,
    activeBreach, breachTime, ackBreach: () => setAckBreach(true), incidentId: INCIDENT_UNIT,
    rules,
    toggleRule: (id) => {
      const r = SECURITY_RULES.find((x) => x.id === id)
      const on = !rules[id]
      setRules((m) => ({ ...m, [id]: on }))
      log(on ? 'good' : 'warning', '—', `Regra "${r.name}" ${on ? 'ativada' : 'desativada'}`)
    },
  }
  return <LiveCtx.Provider value={value}>{children}</LiveCtx.Provider>
}

export function useLive() {
  return useContext(LiveCtx)
}
