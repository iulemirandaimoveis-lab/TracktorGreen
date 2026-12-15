import { useMemo, useState } from 'react'
import { Wallet, Truck, Receipt, PieChart, Download, ShieldAlert } from 'lucide-react'
import { useLive } from '../store'
import { useShell } from '../shell'
import { ownerPortfolio, monthlyHistory, fmt, TG_FEE } from '../engine'
import { OWNERS, MODELS } from '../data'
import { Panel, Stat, Donut, Table, StatusPill, Monogram, BarChart } from '../ui'

const HIST = monthlyHistory()

export default function Owners() {
  const live = useLive()
  const { openUnit } = useShell()
  const [sel, setSel] = useState('O2')

  const all = useMemo(() => OWNERS.map((o) => ownerPortfolio(o.id, live.t)), [live.t])
  const p = all.find((x) => x.owner.id === sel)
  const share = p.gross / all.reduce((a, x) => a + x.gross, 0)

  // extrato: últimos 6 meses, proporcional à participação do proprietário (simulado)
  const statements = HIST.slice(-6).map((h, i, arr) => {
    const gross = h.revenue * share * (0.92 + ((i * 7) % 5) * 0.03)
    const net = gross * (1 - TG_FEE) - p.opex
    const paid = i < arr.length - 1
    return { month: h.month, gross, fee: gross * TG_FEE, opex: p.opex, net, status: paid ? 'Pago' : 'Previsto', date: paid ? `10/${String(((i + 7) % 12) + 1).padStart(2, '0')}` : '10/01' }
  })

  const payback = p.net > 0 ? p.capital / p.net : Infinity
  const liveFleet = live.fleet.filter((u) => u.owner === sel)

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      {/* seletor de proprietário */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        {all.map((x) => {
          const active = x.owner.id === sel
          return (
            <button
              key={x.owner.id}
              onClick={() => setSel(x.owner.id)}
              className="p-panel p-focus text-left px-4 py-3.5 flex items-center gap-3"
              style={{ cursor: 'pointer', color: 'inherit', borderColor: active ? x.owner.color : undefined, background: active ? `color-mix(in srgb, ${x.owner.color} 9%, transparent)` : undefined }}
            >
              <Monogram text={x.owner.initials} color={x.owner.color} size={38} />
              <span className="min-w-0">
                <span className="block truncate" style={{ fontSize: 13.5, fontWeight: 600 }}>{x.owner.name}</span>
                <span className="block" style={{ fontSize: 11.5, color: 'var(--p-text2)' }}>{x.units.length} ativos · {fmt.pct(x.yieldM, 2)} a.m.</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 lg:gap-4">
        <Stat label="Capital alocado" value={fmt.brlK(p.capital)} sub={`${p.units.length} ativos`} />
        <Stat label="Receita bruta · 30d" value={fmt.brlK(p.gross)} sub={`${fmt.pct(share, 1)} da frota`} />
        <Stat label="Repasse líquido · 30d" value={fmt.brlK(p.net)} sub="após taxa e custos" />
        <Stat label="Rentabilidade" value={fmt.pct(p.yieldM, 2)} unit="a.m." sub={`≈ ${fmt.pct(p.yieldM * 12, 1)} a.a. simples`} />
        <Stat label="Payback estimado" value={Number.isFinite(payback) ? fmt.n0(payback) : '—'} unit="meses" sub="no ritmo atual" />
        <Stat label="Utilização" value={fmt.pct(p.utilization)} sub="média dos ativos" />
      </div>

      <div className="grid xl:grid-cols-3 gap-4 lg:gap-5">
        <Panel title={`Ativos de ${p.owner.name}`} icon={Truck} className="xl:col-span-2">
          <Table
            rowKey={(r) => r.unit.id}
            rows={p.units}
            onRowClick={(r) => openUnit(r.unit.id)}
            columns={[
              { key: 'id', label: 'Ativo', render: (r) => <span className="p-num" style={{ fontSize: 15, color: 'var(--p-text0)' }}>{r.unit.id}</span> },
              { key: 'm', label: 'Modelo', render: (r) => MODELS[r.unit.model].type },
              { key: 's', label: 'Agora', render: (r) => <StatusPill status={liveFleet.find((u) => u.id === r.unit.id).status} size="sm" /> },
              { key: 'v', label: 'Valor do ativo', align: 'right', render: (r) => fmt.brl(MODELS[r.unit.model].assetValue) },
              { key: 'g', label: 'Bruto 30d', align: 'right', render: (r) => fmt.brl(r.gross) },
              { key: 'n', label: 'Líquido 30d', align: 'right', render: (r) => <span style={{ color: 'var(--p-text0)' }}>{fmt.brl(r.net)}</span> },
              { key: 'y', label: 'a.m.', align: 'right', render: (r) => fmt.pct(r.yieldM, 2) },
            ]}
          />
        </Panel>

        <Panel title="Repasse diário · 30 dias" icon={Wallet}>
          <BarChart
            items={p.units[0].series.map((_, d) => ({
              value: p.units.reduce((a, u) => a + u.series[d], 0) * (1 - TG_FEE),
              label: `Dia ${d + 1}`,
              short: d % 7 === 0 ? `D${d + 1}` : '',
            }))}
            height={200}
            format={fmt.brl}
            color={p.owner.color}
          />
          <div className="mt-3 flex items-center justify-between" style={{ fontSize: 12.5, color: 'var(--p-text2)' }}>
            <span>Próximo repasse</span>
            <span><span className="p-num" style={{ fontSize: 18, color: 'var(--p-text0)' }}>{fmt.brl(p.net)}</span> · 10/01</span>
          </div>
        </Panel>
      </div>

      <div className="grid xl:grid-cols-3 gap-4 lg:gap-5">
        <Panel title="Extrato de repasses" icon={Receipt} className="xl:col-span-2" action={<button className="p-btn" style={{ height: 30, fontSize: 12 }} onClick={() => live.toast('Extrato gerado', 'good', 'PDF assinado digitalmente · demonstração')}><Download size={13} /> Exportar PDF</button>}>
          <Table
            rowKey={(r) => r.month}
            rows={statements}
            columns={[
              { key: 'month', label: 'Competência', render: (r) => <span style={{ textTransform: 'capitalize', color: 'var(--p-text0)' }}>{r.month}</span> },
              { key: 'gross', label: 'Receita bruta', align: 'right', render: (r) => fmt.brl(r.gross) },
              { key: 'fee', label: `Taxa TG (${Math.round(TG_FEE * 100)}%)`, align: 'right', render: (r) => `− ${fmt.brl(r.fee)}` },
              { key: 'opex', label: 'Seguro, IoT, reserva', align: 'right', render: (r) => `− ${fmt.brl(r.opex)}` },
              { key: 'net', label: 'Repasse', align: 'right', render: (r) => <span className="p-num" style={{ fontSize: 15, color: 'var(--p-text0)' }}>{fmt.brl(r.net)}</span> },
              { key: 'status', label: 'Situação', render: (r) => <span style={{ color: r.status === 'Pago' ? 'var(--st-good)' : 'var(--p-text2)' }}>{r.status} · {r.date}</span> },
            ]}
          />
        </Panel>

        <Panel title="Capital por proprietário" icon={PieChart}>
          <Donut
            items={all.map((x) => ({ label: x.owner.name, value: x.capital, color: x.owner.color }))}
            size={150}
            center={<><span className="p-num" style={{ fontSize: 20 }}>{fmt.brlK(all.reduce((a, x) => a + x.capital, 0))}</span><span className="p-label" style={{ fontSize: 8.5 }}>sob gestão</span></>}
            format={fmt.brlK}
          />
        </Panel>
      </div>

      <div className="flex items-start gap-3 px-4 py-3" style={{ border: '1px solid rgba(251,179,21,0.3)', background: 'rgba(251,179,21,0.06)', borderRadius: 12, fontSize: 12.5, color: 'var(--p-text1)' }}>
        <ShieldAlert size={16} color="var(--st-warning)" style={{ flexShrink: 0, marginTop: 1 }} />
        <span>Valores simulados para demonstração. Rentabilidade passada não garante resultado futuro. A oferta de participação em ativos a terceiros pode caracterizar valor mobiliário e exigir enquadramento junto à CVM antes de qualquer captação.</span>
      </div>
    </div>
  )
}
