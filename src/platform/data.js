/**
 * TG//OS — modelo de dados da demonstração.
 *
 * TODOS OS DADOS SÃO SIMULADOS. Proprietários, contratos, valores e eventos são fictícios
 * e existem apenas para demonstrar a plataforma. Nada aqui é oferta, projeção ou promessa de retorno.
 *
 * Coordenadas do mapa: canvas lógico 1000 × 640. `toLatLon` converte para um pseudo-GPS
 * na Região Metropolitana de Belém apenas para dar verossimilhança à leitura.
 */

export const MAP_W = 1000
export const MAP_H = 640

export function toLatLon(x, y) {
  const lat = -1.3 - (y / MAP_H) * 0.22
  const lon = -48.52 + (x / MAP_W) * 0.34
  return { lat, lon }
}

export function fmtCoord({ lat, lon }) {
  const f = (v, pos, neg) => `${Math.abs(v).toFixed(5)}°${v >= 0 ? pos : neg}`
  return `${f(lat, 'N', 'S')}  ${f(lon, 'L', 'O')}`
}

/* ───────────────────────── MODELOS ───────────────────────── */

export const MODELS = {
  SAG600: {
    id: 'SAG600',
    name: 'SAG600',
    type: 'Cortador Remoto de Relva',
    photo: '/equipamentos/sag600-correntes-campo-640.webp',
    photoFull: '/equipamentos/sag600-correntes-campo.webp',
    assetValue: 185000,
    rate: 52, // R$/h faturado
    fuelLh: 3.2,
    tankL: 38,
    maxRpm: 3600,
    components: [
      { key: 'oleo', name: 'Óleo do motor', interval: 250 },
      { key: 'ar', name: 'Filtro de ar', interval: 500 },
      { key: 'mangual', name: 'Correntes do mangual', interval: 300 },
      { key: 'esteira', name: 'Esteiras de borracha', interval: 1800 },
      { key: 'radio', name: 'Bateria do rádio-controle', interval: 900 },
    ],
  },
  'SE-35': {
    id: 'SE-35',
    name: 'SE-35',
    type: 'Mini Escavadora Compacta',
    photo: '/equipamentos/se35-cabine-640.webp',
    photoFull: '/equipamentos/se35-cabine.webp',
    assetValue: 268000,
    rate: 68,
    fuelLh: 5.8,
    tankL: 52,
    maxRpm: 2400,
    components: [
      { key: 'oleo', name: 'Óleo do motor', interval: 250 },
      { key: 'hidr', name: 'Filtro hidráulico', interval: 1000 },
      { key: 'ar', name: 'Filtro de ar', interval: 500 },
      { key: 'dentes', name: 'Dentes da caçamba', interval: 600 },
      { key: 'esteira', name: 'Esteiras e roletes', interval: 2000 },
    ],
  },
  'YH-500': {
    id: 'YH-500',
    name: 'YH-500',
    type: 'Mini Dumper de Esteiras',
    photo: '/equipamentos/yh500-dumper-640.webp',
    photoFull: '/equipamentos/yh500-dumper.webp',
    studio: true,
    assetValue: 82000,
    rate: 30,
    fuelLh: 2.1,
    tankL: 22,
    maxRpm: 3600,
    components: [
      { key: 'oleo', name: 'Óleo do motor', interval: 200 },
      { key: 'ar', name: 'Filtro de ar', interval: 400 },
      { key: 'basc', name: 'Cilindro basculante', interval: 1200 },
      { key: 'esteira', name: 'Esteiras de borracha', interval: 1500 },
    ],
  },
  'SY-1200': {
    id: 'SY-1200',
    name: 'SY-1200',
    type: 'Rolo Compactador Tandem',
    photo: '/equipamentos/sy1200-patio-640.webp',
    photoFull: '/equipamentos/sy1200-patio.webp',
    assetValue: 148000,
    rate: 46,
    fuelLh: 3.6,
    tankL: 30,
    maxRpm: 3200,
    components: [
      { key: 'oleo', name: 'Óleo do motor', interval: 250 },
      { key: 'vibr', name: 'Rolamento do vibrador', interval: 800 },
      { key: 'ar', name: 'Filtro de ar', interval: 500 },
      { key: 'agua', name: 'Bicos de aspersão', interval: 400 },
    ],
  },
}

/* ───────────────────────── SITES / GEOCERCAS ───────────────────────── */

export const SITES = [
  {
    id: 'BASE',
    name: 'Base TG · Ananindeua',
    short: 'BASE TG',
    kind: 'base',
    cx: 520, cy: 330, rx: 34, ry: 26,
    poly: [[478, 298], [562, 298], [562, 362], [478, 362]],
  },
  {
    id: 'USN',
    name: 'Usina Solar Norte',
    short: 'USINA NORTE',
    kind: 'solar',
    client: 'Solaris Energia (fictício)',
    cx: 770, cy: 160, rx: 90, ry: 52,
    poly: [[660, 92], [880, 92], [880, 228], [660, 228]],
  },
  {
    id: 'USL',
    name: 'Usina Solar Leste',
    short: 'USINA LESTE',
    kind: 'solar',
    client: 'Solaris Energia (fictício)',
    cx: 870, cy: 450, rx: 60, ry: 48,
    poly: [[796, 390], [944, 390], [944, 512], [796, 512]],
  },
  {
    id: 'OBA',
    name: 'Obra Civil Bloco A',
    short: 'OBRA BLOCO A',
    kind: 'obra',
    client: 'Construtora Horizonte (fictício)',
    cx: 375, cy: 225, rx: 46, ry: 34,
    poly: [[318, 180], [436, 176], [440, 272], [314, 276]],
  },
  {
    id: 'LTV',
    name: 'Loteamento Verde',
    short: 'LOTEAMENTO VERDE',
    kind: 'obra',
    client: 'Urbaniza Norte (fictício)',
    cx: 285, cy: 470, rx: 54, ry: 40,
    poly: [[220, 420], [352, 416], [356, 528], [216, 524]],
  },
  {
    id: 'BR316',
    name: 'Rodovia BR-316 · km 12',
    short: 'BR-316 KM 12',
    kind: 'rodovia',
    client: 'Consórcio Viário Leste (fictício)',
    cx: 640, cy: 500, rx: 70, ry: 14,
    poly: [[560, 478], [726, 494], [722, 528], [556, 512]],
  },
  {
    id: 'PRT',
    name: 'Porto Industrial',
    short: 'PORTO',
    kind: 'porto',
    client: 'Terminal Portuário Norte (fictício)',
    cx: 150, cy: 210, rx: 40, ry: 30,
    poly: [[100, 170], [200, 170], [200, 252], [100, 252]],
  },
]

export const SITE_BY_ID = Object.fromEntries(SITES.map((s) => [s.id, s]))

/* ───────────────────────── PROPRIETÁRIOS ───────────────────────── */
/* Nomes fictícios. Modelo: proprietário aporta o ativo, a TG opera, fatura e repassa. */

export const TG_FEE = 0.3 // taxa de gestão sobre a receita bruta

export const OWNERS = [
  { id: 'O1', name: 'TG Frota Própria', kind: 'Frota própria', since: '2024', color: 'var(--viz-1)', initials: 'TG' },
  { id: 'O2', name: 'Vale Verde Participações', kind: 'Holding patrimonial', since: '2025', color: 'var(--viz-2)', initials: 'VV' },
  { id: 'O3', name: 'Marajó Holding', kind: 'Holding patrimonial', since: '2025', color: 'var(--viz-3)', initials: 'MH' },
  { id: 'O4', name: 'Guamá Capital', kind: 'Investidor PJ', since: '2026', color: 'var(--viz-4)', initials: 'GC' },
  { id: 'O5', name: 'Icoaraci Agro', kind: 'Produtor rural', since: '2026', color: 'var(--viz-5)', initials: 'IA' },
]

export const OWNER_BY_ID = Object.fromEntries(OWNERS.map((o) => [o.id, o]))

/* ───────────────────────── OPERADORES ───────────────────────── */

export const OPERATORS = [
  { id: 'OP-114', name: 'R. Siqueira', badge: 'RFID 0x4A21', cert: 'NR-12 · NR-18' },
  { id: 'OP-127', name: 'J. Monteiro', badge: 'RFID 0x4A3F', cert: 'NR-12' },
  { id: 'OP-131', name: 'A. Lobato', badge: 'RFID 0x4B02', cert: 'NR-12 · NR-11' },
  { id: 'OP-142', name: 'M. Ferreira', badge: 'RFID 0x4B19', cert: 'NR-12 · NR-18' },
  { id: 'OP-150', name: 'C. Barata', badge: 'RFID 0x4C77', cert: 'NR-12' },
  { id: 'OP-163', name: 'T. Nogueira', badge: 'RFID 0x4C90', cert: 'NR-12 · NR-35' },
]

/* ───────────────────────── FROTA ───────────────────────── */
/*
 * mode:
 *  - 'work'        operando dentro da geocerca (padrão)
 *  - 'maintenance' parado na base, em OS
 *  - 'incident'    cenário de segurança: deslocamento fora da geocerca fora do horário
 */

export const UNITS = [
  { id: 'TG-SAG-01', model: 'SAG600', owner: 'O1', site: 'USN', hours0: 1284.2, fuel0: 82, op: 'OP-114', mode: 'work', seed: 1, health: 96 },
  { id: 'TG-SAG-02', model: 'SAG600', owner: 'O2', site: 'USN', hours0: 942.7, fuel0: 64, op: 'OP-127', mode: 'work', seed: 2, health: 92 },
  { id: 'TG-SAG-03', model: 'SAG600', owner: 'O2', site: 'USL', hours0: 1618.4, fuel0: 71, op: 'OP-131', mode: 'work', seed: 3, health: 74 },
  { id: 'TG-SAG-04', model: 'SAG600', owner: 'O3', site: 'USL', hours0: 512.9, fuel0: 90, op: 'OP-142', mode: 'work', seed: 4, health: 98 },
  { id: 'TG-SAG-05', model: 'SAG600', owner: 'O4', site: 'LTV', hours0: 388.1, fuel0: 47, op: 'OP-150', mode: 'work', seed: 5, health: 95 },
  { id: 'TG-SE35-01', model: 'SE-35', owner: 'O1', site: 'OBA', hours0: 2210.6, fuel0: 58, op: 'OP-163', mode: 'work', seed: 6, health: 88 },
  { id: 'TG-SE35-02', model: 'SE-35', owner: 'O3', site: 'OBA', hours0: 1377.3, fuel0: 76, op: 'OP-114', mode: 'work', seed: 7, health: 91 },
  { id: 'TG-SE35-03', model: 'SE-35', owner: 'O2', site: 'BR316', hours0: 2894.0, fuel0: 39, op: 'OP-127', mode: 'work', seed: 8, health: 63 },
  { id: 'TG-SE35-04', model: 'SE-35', owner: 'O5', site: 'BASE', hours0: 1902.5, fuel0: 20, op: null, mode: 'maintenance', seed: 9, health: 55 },
  { id: 'TG-YH-01', model: 'YH-500', owner: 'O1', site: 'OBA', hours0: 804.4, fuel0: 68, op: 'OP-131', mode: 'work', seed: 10, health: 93 },
  { id: 'TG-YH-02', model: 'YH-500', owner: 'O4', site: 'LTV', hours0: 655.2, fuel0: 81, op: 'OP-142', mode: 'work', seed: 11, health: 90 },
  { id: 'TG-YH-03', model: 'YH-500', owner: 'O5', site: 'PRT', hours0: 1120.8, fuel0: 54, op: null, mode: 'incident', seed: 12, health: 86 },
  { id: 'TG-SY-01', model: 'SY-1200', owner: 'O1', site: 'BR316', hours0: 1466.0, fuel0: 61, op: 'OP-150', mode: 'work', seed: 13, health: 89 },
  { id: 'TG-SY-02', model: 'SY-1200', owner: 'O3', site: 'BR316', hours0: 1733.9, fuel0: 44, op: 'OP-163', mode: 'work', seed: 14, health: 71 },
]

export const UNIT_BY_ID = Object.fromEntries(UNITS.map((u) => [u.id, u]))

/* ───────────────────────── MANUTENÇÃO ───────────────────────── */

export const PREDICTIONS = [
  {
    id: 'PR-1',
    unit: 'TG-SE35-03',
    component: 'Vedação do cilindro do braço',
    signal: 'Pressão hidráulica oscilando ±18 bar em ciclos de escavação',
    prob: 0.78,
    days: 6,
    avoided: 14200,
    action: 'Trocar kit de vedação na janela de chuva de quinta-feira',
    severity: 'critical',
  },
  {
    id: 'PR-2',
    unit: 'TG-SAG-03',
    component: 'Rolamento do eixo do mangual',
    signal: 'Vibração 2,4× acima da assinatura do modelo a 3.200 rpm',
    prob: 0.64,
    days: 11,
    avoided: 6800,
    action: 'Substituir rolamento na próxima parada programada',
    severity: 'serious',
  },
  {
    id: 'PR-3',
    unit: 'TG-SY-02',
    component: 'Radiador',
    signal: 'Temperatura do motor +9 °C sobre a linha de base com a mesma carga',
    prob: 0.52,
    days: 15,
    avoided: 4100,
    action: 'Limpeza do radiador e verificação do ventilador',
    severity: 'warning',
  },
]

export const WORK_ORDERS = [
  { id: 'OS-2291', unit: 'TG-SE35-04', title: 'Revisão 2.000 h + bomba hidráulica', stage: 'exec', tech: 'Oficina Base', eta: 'Hoje 17:00', cost: 9850, kind: 'Corretiva' },
  { id: 'OS-2295', unit: 'TG-SE35-03', title: 'Kit de vedação — cilindro do braço', stage: 'scheduled', tech: 'Equipe móvel 2', eta: 'Qui 08:00', cost: 3200, kind: 'Preditiva' },
  { id: 'OS-2296', unit: 'TG-SAG-03', title: 'Rolamento do eixo do mangual', stage: 'scheduled', tech: 'Equipe móvel 1', eta: 'Seg 07:30', cost: 1450, kind: 'Preditiva' },
  { id: 'OS-2297', unit: 'TG-SY-02', title: 'Limpeza de radiador', stage: 'open', tech: '—', eta: 'A definir', cost: 380, kind: 'Preditiva' },
  { id: 'OS-2298', unit: 'TG-SAG-01', title: 'Troca de óleo 1.250 h', stage: 'open', tech: '—', eta: 'A definir', cost: 420, kind: 'Preventiva' },
  { id: 'OS-2284', unit: 'TG-YH-02', title: 'Troca de filtro de ar', stage: 'done', tech: 'Equipe móvel 1', eta: 'Concluída ontem', cost: 190, kind: 'Preventiva' },
  { id: 'OS-2280', unit: 'TG-SE35-01', title: 'Substituição de dentes da caçamba', stage: 'done', tech: 'Oficina Base', eta: 'Concluída 12/12', cost: 1760, kind: 'Preventiva' },
]

/* ───────────────────────── CONTRATOS ───────────────────────── */

export const CONTRACTS = [
  { id: 'CT-0412', client: 'Solaris Energia', site: 'USN', scope: 'Roçada de usina solar · 46 ha', units: ['TG-SAG-01', 'TG-SAG-02'], status: 'Faturado', due: '05/12' },
  { id: 'CT-0415', client: 'Solaris Energia', site: 'USL', scope: 'Roçada de usina solar · 31 ha', units: ['TG-SAG-03', 'TG-SAG-04'], status: 'A faturar', due: '20/12' },
  { id: 'CT-0398', client: 'Construtora Horizonte', site: 'OBA', scope: 'Fundações e movimentação de terra', units: ['TG-SE35-01', 'TG-SE35-02', 'TG-YH-01'], status: 'Faturado', due: '10/12' },
  { id: 'CT-0421', client: 'Urbaniza Norte', site: 'LTV', scope: 'Limpeza de lotes e transporte interno', units: ['TG-SAG-05', 'TG-YH-02'], status: 'Em atraso', due: '01/12' },
  { id: 'CT-0407', client: 'Consórcio Viário Leste', site: 'BR316', scope: 'Drenagem e compactação de acostamento', units: ['TG-SE35-03', 'TG-SY-01', 'TG-SY-02'], status: 'A faturar', due: '22/12' },
  { id: 'CT-0388', client: 'Terminal Portuário Norte', site: 'PRT', scope: 'Movimentação interna de granéis', units: ['TG-YH-03'], status: 'Faturado', due: '08/12' },
]

/* ───────────────────────── SEGURANÇA ───────────────────────── */

export const SECURITY_RULES = [
  { id: 'R1', name: 'Geocerca por contrato', desc: 'Alerta imediato ao cruzar o perímetro do canteiro', on: true },
  { id: 'R2', name: 'Janela operacional 06h–19h', desc: 'Ignição fora do horário exige liberação do gestor', on: true },
  { id: 'R3', name: 'Ignição só com crachá RFID', desc: 'Operador não habilitado não dá partida', on: true },
  { id: 'R4', name: 'Antifurto com imobilização remota', desc: 'Corte de combustível via relé, só com máquina parada', on: true },
  { id: 'R5', name: 'Detecção de violação do rastreador', desc: 'Bateria de backup + alerta de antena desconectada', on: true },
  { id: 'R6', name: 'Excesso de inclinação', desc: 'Alerta acima de 25° de tombamento lateral', on: false },
]

export const SECURITY_EVENTS_SEED = [
  { t: '03:42', level: 'critical', unit: 'TG-YH-03', msg: 'Movimento fora da geocerca do Porto Industrial · fora da janela operacional' },
  { t: '03:41', level: 'serious', unit: 'TG-YH-03', msg: 'Ignição sem crachá RFID reconhecido' },
  { t: '02:18', level: 'warning', unit: 'TG-SY-02', msg: 'Antena GPS com sinal intermitente (12 min)' },
  { t: '19:06', level: 'good', unit: 'TG-SE35-01', msg: 'Desligamento remoto no fim do turno' },
  { t: '18:57', level: 'good', unit: 'TG-SAG-02', msg: 'Retorno à área de estacionamento da usina' },
  { t: '17:30', level: 'warning', unit: 'TG-SAG-05', msg: 'Inclinação lateral de 22° detectada em talude' },
]

export const CAMERAS = [
  { id: 'CAM-PRT-02', site: 'PRT', label: 'Porto · Portão 2' },
  { id: 'CAM-OBA-01', site: 'OBA', label: 'Bloco A · Pátio' },
  { id: 'CAM-USN-04', site: 'USN', label: 'Usina Norte · Acesso' },
  { id: 'CAM-BASE-01', site: 'BASE', label: 'Base TG · Oficina' },
]
