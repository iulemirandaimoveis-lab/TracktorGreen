import { DAYS } from './engine'

export function dayLabels() {
  const today = new Date()
  return Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(today)
    d.setDate(today.getDate() - (DAYS - 1 - i))
    return i % 5 === 4 || i === DAYS - 1 ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}` : ''
  })
}

export function dayNames() {
  const today = new Date()
  return Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(today)
    d.setDate(today.getDate() - (DAYS - 1 - i))
    return d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })
  })
}
