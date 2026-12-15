import { createContext, useContext } from 'react'

export const ShellCtx = createContext(null)
export const useShell = () => useContext(ShellCtx)

export const VIEWS = [
  { id: 'visao-geral', label: 'Visão geral', short: 'Geral' },
  { id: 'frota', label: 'Frota', short: 'Frota' },
  { id: 'mapa', label: 'Mapa & GPS', short: 'Mapa' },
  { id: 'manutencao', label: 'Manutenção', short: 'Manut.' },
  { id: 'receita', label: 'Receita', short: 'Receita' },
  { id: 'proprietarios', label: 'Proprietários', short: 'Donos' },
  { id: 'seguranca', label: 'Segurança', short: 'Segur.' },
  { id: 'inteligencia', label: 'Inteligência', short: 'IA' },
]

export const VIEW_SUB = {
  'visao-geral': 'Centro de comando da operação em tempo real',
  frota: '14 ativos conectados · IoT, telemetria e comandos remotos',
  mapa: 'Rastreamento GNSS, rastros e geocercas por contrato',
  manutencao: 'Manutenção preditiva, ordens de serviço e vida útil de componentes',
  receita: 'Faturamento por ativo, contrato e cliente',
  proprietarios: 'Portfólio, repasses e rentabilidade de cada proprietário',
  seguranca: 'Antifurto, geocercas, controle de acesso e trilha de auditoria',
  inteligencia: 'Recomendações, previsões e copiloto operacional',
}
