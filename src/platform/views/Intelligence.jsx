import { useEffect, useMemo, useRef, useState } from 'react'
import { Sparkles, Send, Lightbulb, Activity, Bot, Check, X, TrendingUp } from 'lucide-react'
import { useLive } from '../store'
import { useShell } from '../shell'
import { unitState, fleetRevenueSeries, ownerPortfolio, monthlyHistory, forecast, todayFraction, fmt } from '../engine'
import { OWNERS, UNIT_BY_ID, PREDICTIONS, toLatLon, fmtCoord } from '../data'
import { Panel, AreaChart } from '../ui'

const HIST = monthlyHistory()
const FC = forecast(HIST)

const RECS = [
  { id: 'r1', cat: 'Manutenção', impact: 14200, per: 'evitado', conf: 0.78, unit: 'TG-SE35-03', title: 'Antecipar a troca de vedação da TG-SE35-03 para quinta-feira', why: 'Oscilação de ±18 bar na pressão hidráulica casa com o padrão das últimas 4 falhas de cilindro do modelo. Quinta tem 80% de chuva prevista: parada sem perda de produção.' },
  { id: 'r2', cat: 'Receita', impact: 6800, per: '/mês', conf: 0.71, title: 'Vender a janela ociosa de sábado à tarde', why: 'A frota fica 45% ociosa aos sábados após 12h. Pacote de roçada para condomínios e loteamentos próximos à base absorve ~120 h/mês.' },
  { id: 'r3', cat: 'Operação', impact: 3900, per: '/mês', conf: 0.66, unit: 'TG-SAG-05', title: 'Realocar a TG-SAG-05 do Loteamento Verde para a Usina Leste', why: 'O contrato CT-0421 está em atraso e a utilização da unidade caiu para 61%. A Usina Leste tem 31 ha com roçada vencida.' },
  { id: 'r4', cat: 'Financeiro', impact: 9400, per: 'em risco', conf: 0.83, title: 'Cobrar a Urbaniza Norte (CT-0421, 14 dias em atraso)', why: 'Histórico de pagamento do cliente piorou 3 meses seguidos. Sugestão: régua de cobrança automática e suspensão operacional a partir de 21 dias.' },
  { id: 'r5', cat: 'Segurança', impact: null, conf: 0.9, unit: 'TG-SAG-05', title: 'Ativar a regra de inclinação (R6) nas SAG600 que roçam taludes', why: 'A TG-SAG-05 registrou 22° de inclinação lateral ontem. O limite de tombamento do modelo é 30°: a margem é pequena.' },
  { id: 'r6', cat: 'Energia', impact: 2100, per: '/mês', conf: 0.74, title: 'Modo ECO automático em roçada leve nas usinas', why: 'Em vegetação abaixo de 30 cm a carga do motor fica em 48%. O perfil ECO reduz o consumo em 12% sem perda de área por hora.' },
]

const CAT_COLOR = { Manutenção: 'var(--viz-4)', Receita: 'var(--viz-1)', Operação: 'var(--viz-2)', Financeiro: 'var(--viz-3)', Segurança: 'var(--viz-5)', Energia: 'var(--viz-1)' }

const QUESTIONS = [
  'Quais ativos estão em risco hoje?',
  'Quanto a frota faturou hoje?',
  'Qual proprietário tem a melhor rentabilidade?',
  'Onde está a TG-YH-03 agora?',
]

function answer(q, live) {
  const s = q.toLowerCase()
  if (s.includes('risco') || s.includes('falha') || s.includes('manuten')) {
    const risky = live.fleet.filter((u) => u.health < 75 || u.status === 'alerta')
    return `Hoje ${risky.length} ativos pedem atenção:\n\n${risky.map((u) => {
      const p = PREDICTIONS.find((x) => x.unit === u.id)
      return `• ${u.id}: ${u.status === 'alerta' ? 'fora da geocerca, sem crachá RFID' : p ? `${p.component.toLowerCase()} (${Math.round(p.prob * 100)}% de falha em ${p.days} dias)` : `saúde ${u.health}/100`}`
    }).join('\n')}\n\nPrioridade: ${live.fleet.some((u) => u.status === 'alerta') ? 'imobilizar a TG-YH-03 e depois tratar a OS da TG-SE35-03.' : 'a OS preditiva da TG-SE35-03.'}`
  }
  if (s.includes('fatur') || s.includes('receita') || s.includes('hoje')) {
    const series = fleetRevenueSeries(live.t)
    const today = series[series.length - 1]
    const proj = today / todayFraction(live.t)
    const avg = series.slice(0, -1).filter((v) => v > 0).reduce((a, v, _, arr) => a + v / arr.length, 0)
    return `Até agora a frota faturou ${fmt.brl(today)} hoje (${fmt.pct(todayFraction(live.t))} do turno).\n\nNo ritmo atual o dia fecha em cerca de ${fmt.brl(proj)}, ${proj >= avg ? 'acima' : 'abaixo'} da média dos dias úteis (${fmt.brl(avg)}). As SE-35 respondem pela maior parte, por terem a maior tarifa-hora.`
  }
  if (s.includes('propriet') || s.includes('dono') || s.includes('rentab')) {
    const all = OWNERS.map((o) => ownerPortfolio(o.id, live.t)).sort((a, b) => b.yieldM - a.yieldM)
    return `Ranking de rentabilidade líquida (30 dias):\n\n${all.map((p, i) => `${i + 1}. ${p.owner.name}: ${fmt.pct(p.yieldM, 2)} a.m. · ${fmt.brl(p.net)} de repasse`).join('\n')}\n\nA ${all[0].owner.name} lidera pela alta utilização dos seus ativos. A ${all[all.length - 1].owner.name} tem um ativo em revisão de 2.000 h neste mês.`
  }
  if (s.includes('onde') || s.includes('yh-03') || s.includes('local')) {
    const id = (s.match(/tg-[a-z0-9]+-\d+/) || ['tg-yh-03'])[0].toUpperCase()
    const base = UNIT_BY_ID[id]
    if (!base) return `Não encontrei o ativo ${id}.`
    const u = unitState(base, live.t, live.ctx)
    return `${u.id} está em ${fmtCoord(toLatLon(...u.pos))}, ${u.inFence ? 'dentro' : 'FORA'} da geocerca de ${u.siteInfo.name}.\n\nSituação: ${u.status === 'alerta' ? `em movimento a ${u.speed} km/h, sem operador identificado. Recomendo imobilizar agora.` : u.status === 'bloqueado' ? 'imobilizado remotamente, aguardando recolhimento.' : `${u.status}, ${u.speed} km/h.`}`
  }
  return 'Posso responder sobre risco de falha, faturamento, rentabilidade por proprietário e a posição de qualquer ativo (ex.: "onde está a TG-SAG-03?"). Nesta demonstração, as respostas são geradas a partir dos dados simulados em tempo real.'
}

function Typed({ text, scrollRef }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const id = setInterval(() => {
      setN((v) => {
        if (v >= text.length) { clearInterval(id); return v }
        return v + 3
      })
      const el = scrollRef?.current
      if (el) el.scrollTop = el.scrollHeight
    }, 16)
    return () => clearInterval(id)
  }, [text, scrollRef])
  return <span style={{ whiteSpace: 'pre-wrap' }}>{text.slice(0, n)}{n < text.length && <span className="p-blink">▍</span>}</span>
}

export default function Intelligence() {
  const live = useLive()
  const { openUnit } = useShell()
  const [state, setState] = useState({})
  const [chat, setChat] = useState([{ role: 'ai', text: 'Olá. Sou o copiloto da TG//OS. Analiso telemetria, manutenção, contratos e segurança em tempo real. Pergunte algo ou escolha uma sugestão.', typed: true }])
  const [input, setInput] = useState('')
  const boxRef = useRef(null)

  const ask = (q) => {
    if (!q.trim()) return
    setChat((c) => [...c, { role: 'user', text: q }, { role: 'ai', text: answer(q, live) }])
    setInput('')
  }

  const act = (r, v) => {
    setState((s) => ({ ...s, [r.id]: v }))
    if (v === 'ok') { live.toast('Recomendação aplicada', 'good', r.title); live.log('good', r.unit || '—', `IA: ${r.title}`) }
  }

  // detecção de anomalia: pressão hidráulica da SE35-03 vs. banda normal do modelo
  const anomaly = useMemo(() => {
    const u = UNIT_BY_ID['TG-SE35-03']
    return Array.from({ length: 60 }, (_, i) => unitState(u, Math.max(0, live.t - 59 + i), live.ctx).hydraulic)
  }, [live.t, live.ctx])

  const pending = RECS.filter((r) => !state[r.id])
  const total = pending.reduce((a, r) => a + (r.per === '/mês' ? r.impact : 0), 0)

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <div className="p-panel px-6 py-5 relative overflow-hidden" style={{ background: 'radial-gradient(ellipse at 0% 0%, rgba(76,175,80,0.16), transparent 55%), radial-gradient(ellipse at 100% 100%, rgba(51,140,237,0.12), transparent 55%)', borderColor: 'rgba(76,175,80,0.25)' }}>
        <div className="flex items-center gap-2 p-label" style={{ color: 'var(--p-green)' }}><Sparkles size={13} /> TG Intelligence · síntese do dia</div>
        <p className="mt-3 max-w-[920px]" style={{ fontSize: 'clamp(17px, 2vw, 22px)', lineHeight: 1.4, fontWeight: 300 }}>
          A operação está <strong style={{ fontWeight: 600 }}>saudável e acima da meta de disponibilidade</strong>. Há <strong style={{ fontWeight: 600 }}>{pending.length} recomendações pendentes</strong>, com potencial de <strong style={{ fontWeight: 600, color: 'var(--p-green)' }}>{fmt.brl(total)}/mês</strong> em receita e economia{live.fleet.some((u) => u.status === 'alerta') ? <>, e <strong style={{ fontWeight: 600, color: 'var(--st-critical)' }}>um incidente de segurança</strong> exige ação imediata</> : ''}.
        </p>
      </div>

      <div className="grid xl:grid-cols-[1fr_420px] gap-4 lg:gap-5">
        <Panel title="Recomendações priorizadas" icon={Lightbulb}>
          <div className="grid md:grid-cols-2 gap-3">
            {RECS.map((r) => {
              const st = state[r.id]
              return (
                <div key={r.id} className="p-panel p-4 flex flex-col gap-2.5" style={{ opacity: st ? 0.5 : 1, transition: 'opacity .3s ease' }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="p-chip" style={{ height: 20, fontSize: 10.5 }}><span style={{ width: 6, height: 6, borderRadius: 6, background: CAT_COLOR[r.cat] }} />{r.cat}</span>
                    <span className="p-mono" style={{ fontSize: 10.5, color: 'var(--p-text2)' }}>confiança {Math.round(r.conf * 100)}%</span>
                  </div>
                  <div style={{ fontSize: 14.5, fontWeight: 600, lineHeight: 1.3 }}>{r.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--p-text2)', lineHeight: 1.45 }}>{r.why}</div>
                  <div className="flex items-center justify-between gap-2 mt-auto pt-1">
                    <span className="p-num" style={{ fontSize: 19 }}>{r.impact ? fmt.brl(r.impact) : 'Risco ↓'}<span style={{ fontSize: 11, color: 'var(--p-text2)', marginLeft: 4 }}>{r.per || 'segurança'}</span></span>
                    {st ? (
                      <span style={{ fontSize: 12, color: st === 'ok' ? 'var(--st-good)' : 'var(--p-text3)' }}>{st === 'ok' ? 'Aplicada' : 'Descartada'}</span>
                    ) : (
                      <span className="flex gap-1.5">
                        {r.unit && <button className="p-btn" style={{ height: 30, fontSize: 12 }} onClick={() => openUnit(r.unit)}>Ver</button>}
                        <button className="p-btn" aria-label="Descartar" style={{ height: 30, width: 30, padding: 0 }} onClick={() => act(r, 'no')}><X size={13} /></button>
                        <button className="p-btn p-btn-primary" style={{ height: 30, fontSize: 12 }} onClick={() => act(r, 'ok')}><Check size={13} /> Aplicar</button>
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>

        <Panel title="Copiloto operacional" icon={Bot} className="xl:sticky xl:top-0 self-start w-full">
          <div ref={boxRef} className="flex flex-col gap-3 overflow-y-auto pr-1" style={{ height: 360 }}>
            {chat.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} p-in`}>
                <div style={{
                  maxWidth: '88%', padding: '10px 13px', borderRadius: 14, fontSize: 13.5, lineHeight: 1.5,
                  background: m.role === 'user' ? 'var(--p-green)' : 'rgba(255,255,255,0.05)',
                  color: m.role === 'user' ? '#06120a' : 'var(--p-text0)',
                  border: m.role === 'user' ? 'none' : '1px solid var(--p-line)',
                  borderBottomRightRadius: m.role === 'user' ? 4 : 14,
                  borderBottomLeftRadius: m.role === 'user' ? 14 : 4,
                }}>
                  {m.role === 'ai' && !m.typed ? <Typed text={m.text} scrollRef={boxRef} /> : <span style={{ whiteSpace: 'pre-wrap' }}>{m.text}</span>}
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {QUESTIONS.map((q) => (
              <button key={q} onClick={() => ask(q)} className="p-chip p-focus" style={{ cursor: 'pointer', background: 'rgba(255,255,255,0.03)', height: 26, fontSize: 11.5 }}>{q}</button>
            ))}
          </div>
          <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); ask(input) }}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Pergunte sobre a operação…" className="flex-1 outline-none px-3" style={{ height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid var(--p-line2)', color: 'var(--p-text0)', fontSize: 13.5 }} />
            <button className="p-btn p-btn-primary" aria-label="Enviar" style={{ width: 38, padding: 0, height: 38 }}><Send size={15} /></button>
          </form>
        </Panel>
      </div>

      <div className="grid xl:grid-cols-2 gap-4 lg:gap-5">
        <Panel title="Detecção de anomalia · pressão hidráulica TG-SE35-03 · 60 s" icon={Activity}>
          <AnomalyChart data={anomaly} lo={190} hi={220} />
          <div className="flex flex-wrap items-center gap-4 mt-3" style={{ fontSize: 11.5, color: 'var(--p-text2)' }}>
            <span className="flex items-center gap-1.5"><span style={{ width: 14, height: 8, background: 'rgba(76,175,80,0.18)', borderRadius: 2 }} />Faixa normal do modelo (aprendida de 14 ativos)</span>
            <span className="flex items-center gap-1.5"><span style={{ width: 8, height: 8, borderRadius: 8, background: 'var(--st-critical)' }} />Leitura fora da faixa</span>
          </div>
        </Panel>
        <Panel title="Previsão de receita · 3 meses" icon={TrendingUp}>
          <AreaChart
            data={[...HIST.map((h) => h.revenue), ...FC.map(() => null)]}
            band={[...HIST.map((h, i) => (i === HIST.length - 1 ? { lo: h.revenue, hi: h.revenue, mid: h.revenue } : null)), ...FC.map((f) => ({ lo: f.lo, hi: f.hi, mid: f.revenue }))]}
            labels={[...HIST.map((h) => h.month), ...FC.map((f) => `${f.month}*`)]}
            height={200}
            format={(v, axis) => (axis ? `${Math.round(v / 1000)}k` : fmt.brl(v))}
          />
          <p className="mt-2" style={{ fontSize: 11.5, color: 'var(--p-text3)' }}>* Projeção: queda sazonal no período chuvoso, compensada pela entrada de 2 contratos de usina em fevereiro.</p>
        </Panel>
      </div>
    </div>
  )
}

function AnomalyChart({ data, lo, hi }) {
  const W = 600
  const H = 170
  const min = 150
  const max = 250
  const x = (i) => 36 + (i / (data.length - 1)) * (W - 46)
  const y = (v) => 10 + (1 - (v - min) / (max - min)) * (H - 30)
  const d = data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" role="img" aria-label="Pressão hidráulica com faixa normal">
      {[160, 190, 220, 250].map((v) => (
        <g key={v}>
          <line x1={36} x2={W - 10} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.05)" vectorEffect="non-scaling-stroke" />
          <text x={30} y={y(v) + 3} textAnchor="end" fontSize="10" fill="var(--p-text3)" fontFamily="Space Mono">{v}</text>
        </g>
      ))}
      <rect x={36} y={y(hi)} width={W - 46} height={y(lo) - y(hi)} fill="rgba(76,175,80,0.12)" />
      <path d={d} fill="none" stroke="var(--viz-2)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      {data.map((v, i) => (v > hi || v < lo) && v > 0 ? <circle key={i} cx={x(i)} cy={y(v)} r="3.2" fill="var(--st-critical)" stroke="var(--p-panel)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /> : null)}
      <text x={W - 12} y={H - 4} textAnchor="end" fontSize="10" fill="var(--p-text3)" fontFamily="Space Mono">bar · agora →</text>
    </svg>
  )
}
