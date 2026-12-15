import { useMemo, useState } from 'react'
import { TrendingUp, Layers, FileText, Truck, Scale } from 'lucide-react'
import { useLive } from '../store'
import { useShell } from '../shell'
import { fleetRevenueSeries, unitEconomics, monthlyHistory, forecast, fmt, TG_FEE } from '../engine'
import { UNITS, MODELS, CONTRACTS, SITE_BY_ID } from '../data'
import { dayLabels, dayNames } from '../dates'
import { Panel, Stat, AreaChart, BarChart, HBar, Table, Segmented, ToneTag } from '../ui'

const HIST = monthlyHistory()
const FC = forecast(HIST)
const STATUS_TONE = { Faturado: 'good', 'A faturar': 'neutral', 'Em atraso': 'serious' }

export default function Revenue() {
  const { t } = useLive()
  const { openUnit } = useShell()
  const [range, setRange] = useState('30d')

  const series = useMemo(() => fleetRevenueSeries(t), [t])
  const labels = useState(dayLabels)[0]
  const names = useState(dayNames)[0]
  const eco = useMemo(() => UNITS.map((u) => ({ u, ...unitEconomics(u, t) })), [t])

  const gross = eco.reduce((a, e) => a + e.gross, 0)
  const fee = gross * TG_FEE
  const opex = eco.reduce((a, e) => a + e.opex.total, 0)
  const hours = eco.reduce((a, e) => a + e.hours, 0)
  const util = eco.reduce((a, e) => a + e.utilization, 0) / eco.length

  const byModel = Object.keys(MODELS).map((m, i) => ({
    label: m,
    value: eco.filter((e) => e.u.model === m).reduce((a, e) => a + e.gross, 0),
    n: eco.filter((e) => e.u.model === m).length,
    color: `var(--viz-${i + 1})`,
  })).sort((a, b) => b.value - a.value)

  const contracts = CONTRACTS.map((c) => ({
    ...c,
    value: eco.filter((e) => c.units.includes(e.u.id)).reduce((a, e) => a + e.gross, 0),
    siteName: SITE_BY_ID[c.site].name,
  }))

  const monthly = [...HIST.map((h) => h.revenue), ...FC.map(() => null)]
  const band = [...HIST.map((h, i) => (i === HIST.length - 1 ? { lo: h.revenue, hi: h.revenue, mid: h.revenue } : null)), ...FC.map((f) => ({ lo: f.lo, hi: f.hi, mid: f.revenue }))]
  const mLabels = [...HIST.map((h) => h.month), ...FC.map((f) => `${f.month}*`)]

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 lg:gap-4">
        <Stat label="Receita bruta · 30 dias" value={fmt.brlK(gross)} delta={10.4} sub="vs. mês anterior" />
        <Stat label="Taxa de gestão TG" value={fmt.brlK(fee)} sub={`${Math.round(TG_FEE * 100)}% da receita bruta`} />
        <Stat label="Repasse a proprietários" value={fmt.brlK(gross - fee - opex)} sub="após seguro, IoT e reserva técnica" />
        <Stat label="Horas faturadas" value={fmt.n0(hours)} unit="h" delta={6.8} sub="30 dias" />
        <Stat label="Utilização média" value={fmt.pct(util)} delta={3.2} sub="base 8 h/dia" />
      </div>

      <div className="grid xl:grid-cols-3 gap-4 lg:gap-5">
        <Panel
          title={range === '30d' ? 'Receita diária · 30 dias' : 'Receita mensal · 12 meses + projeção'}
          icon={TrendingUp}
          className="xl:col-span-2"
          action={<Segmented options={[{ value: '30d', label: '30 dias' }, { value: '12m', label: '12 meses' }]} value={range} onChange={setRange} />}
        >
          {range === '30d' ? (
            <BarChart
              items={series.map((v, i) => ({ value: v, label: names[i], short: labels[i], note: i === series.length - 1 ? 'hoje · parcial, ao vivo' : v === 0 ? 'domingo · sem faturamento' : undefined, color: i === series.length - 1 ? 'var(--viz-2)' : undefined }))}
              height={260}
              format={fmt.brl}
            />
          ) : (
            <>
              <AreaChart data={monthly} band={band} labels={mLabels} height={260} format={(v, axis) => (axis ? `${Math.round(v / 1000)}k` : fmt.brl(v))} />
              <p className="mt-2" style={{ fontSize: 11.5, color: 'var(--p-text3)' }}>* Projeção com faixa de incerteza (linha tracejada). Considera sazonalidade de chuvas e contratos em carteira. Simulação.</p>
            </>
          )}
        </Panel>

        <Panel title="Receita por modelo" icon={Layers}>
          {byModel.map((m) => (
            <HBar key={m.label} label={m.label} sub={`${m.n} ativos`} value={m.value} max={byModel[0].value} right={fmt.brlK(m.value)} color={m.color} />
          ))}
          <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--p-line)' }}>
            <div className="p-label mb-2">Receita por ativo-hora</div>
            {byModel.map((m) => (
              <div key={m.label} className="flex justify-between py-1" style={{ fontSize: 12.5, color: 'var(--p-text1)' }}>
                <span>{m.label}</span><span className="p-mono" style={{ fontSize: 11.5 }}>{fmt.brl(MODELS[m.label].rate)}/h</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Contratos ativos" icon={FileText}>
        <Table
          rowKey={(r) => r.id}
          rows={contracts}
          columns={[
            { key: 'id', label: 'Contrato', render: (r) => <span className="p-mono" style={{ fontSize: 12, color: 'var(--p-text0)' }}>{r.id}</span> },
            { key: 'client', label: 'Cliente', render: (r) => <span style={{ color: 'var(--p-text0)' }}>{r.client}</span> },
            { key: 'scope', label: 'Escopo' },
            { key: 'siteName', label: 'Local' },
            { key: 'units', label: 'Ativos', align: 'right', render: (r) => r.units.length },
            { key: 'value', label: 'Faturamento 30d', align: 'right', render: (r) => <span className="p-num" style={{ fontSize: 15, color: 'var(--p-text0)' }}>{fmt.brl(r.value)}</span> },
            { key: 'status', label: 'Situação', render: (r) => <ToneTag tone={STATUS_TONE[r.status]}>{r.status} · {r.due}</ToneTag> },
          ]}
        />
      </Panel>

      <div className="grid xl:grid-cols-2 gap-4 lg:gap-5">
        <Panel title="Resultado por ativo · 30 dias" icon={Truck}>
          <Table
            rowKey={(r) => r.u.id}
            rows={eco.slice().sort((a, b) => b.net - a.net)}
            onRowClick={(r) => openUnit(r.u.id)}
            columns={[
              { key: 'id', label: 'Ativo', render: (r) => <span style={{ color: 'var(--p-text0)' }}>{r.u.id}</span> },
              { key: 'h', label: 'Horas', align: 'right', render: (r) => fmt.n0(r.hours) },
              { key: 'g', label: 'Bruto', align: 'right', render: (r) => fmt.brl(r.gross) },
              { key: 'n', label: 'Líquido dono', align: 'right', render: (r) => <span style={{ color: 'var(--p-text0)' }}>{fmt.brl(r.net)}</span> },
              { key: 'y', label: 'a.m.', align: 'right', render: (r) => fmt.pct(r.yieldM, 2) },
            ]}
          />
        </Panel>

        <Panel title="Cascata da receita · 30 dias" icon={Scale}>
          <Waterfall gross={gross} fee={fee} opex={eco.reduce((a, e) => ({ ins: a.ins + e.opex.insurance, iot: a.iot + e.opex.telemetry, res: a.res + e.opex.reserve }), { ins: 0, iot: 0, res: 0 })} />
        </Panel>
      </div>
    </div>
  )
}

function Waterfall({ gross, fee, opex }) {
  const steps = [
    { label: 'Receita bruta', v: gross, kind: 'total' },
    { label: 'Taxa de gestão TG', v: -fee },
    { label: 'Seguro', v: -opex.ins },
    { label: 'Conectividade IoT', v: -opex.iot },
    { label: 'Reserva técnica', v: -opex.res },
  ]
  const net = steps.reduce((a, s) => a + s.v, 0)
  steps.push({ label: 'Repasse líquido', v: net, kind: 'total' })
  let run = 0
  return (
    <div className="flex flex-col gap-2.5 pt-1">
      {steps.map((s, i) => {
        const start = s.kind === 'total' ? 0 : run + s.v
        const width = Math.abs(s.v)
        if (s.kind !== 'total') run += s.v
        else run = s.v
        return (
          <div key={i} className="grid items-center gap-3" style={{ gridTemplateColumns: '130px 1fr 90px' }}>
            <span style={{ fontSize: 12.5, color: s.kind ? 'var(--p-text0)' : 'var(--p-text2)' }}>{s.label}</span>
            <div className="relative" style={{ height: 18 }}>
              <div style={{ position: 'absolute', left: `${(start / gross) * 100}%`, width: `${Math.max(0.6, (width / gross) * 100)}%`, top: 0, bottom: 0, borderRadius: 4, background: s.kind ? (i === 0 ? 'var(--viz-1)' : 'var(--viz-2)') : 'rgba(255,255,255,0.16)' }} />
            </div>
            <span className="p-num text-right" style={{ fontSize: 15 }}>{s.v < 0 ? '−' : ''}{fmt.brlK(Math.abs(s.v))}</span>
          </div>
        )
      })}
      <p className="mt-2" style={{ fontSize: 11.5, color: 'var(--p-text3)' }}>Manutenção é custeada pelo fundo de reserva técnica; combustível e operador, pelo contratante.</p>
    </div>
  )
}
