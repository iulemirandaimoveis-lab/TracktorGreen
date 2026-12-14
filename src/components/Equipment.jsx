import { useEffect, useRef, useState } from 'react'
import { ChevronRight, ArrowRight } from 'lucide-react'

const CATEGORIES = ['Todos', 'Corte e Manutenção', 'Escavação', 'Transporte', 'Compactação', 'Elevação']

const EQUIPMENT = [
  {
    id: 'SAG600',
    name: 'SAG600',
    fullName: 'Cortador Remoto de Relva',
    category: 'Corte e Manutenção',
    tag: 'CONTROLE REMOTO',
    tagColor: '#4CAF50',
    application: 'Áreas verdes, taludes, terrenos inclinados e acessos de difícil entrada manual',
    benefit: 'Operação 100% remota eliminando exposição do operador em terrenos de risco',
    specs: ['Esteiras borracha', 'Motor diesel', 'Controle 500m', 'IP65'],
    gallery: [
      { file: 'sag600-jardim', alt: 'Cortador remoto Tracktor Green com lâmina frontal em jardim residencial' },
      { file: 'sag600-correntes-campo', alt: 'Cortador remoto Tracktor Green com mangual de correntes sobre gramado' },
      { file: 'sag600-correntes-estudio', alt: 'Cortador remoto Tracktor Green com mangual de correntes — vista de estúdio', studio: true },
      { file: 'sag600-superior', alt: 'Cortador remoto Tracktor Green — vista superior com motor e rádio-controle' },
      { file: 'sag600-campo', alt: 'Cortador remoto Tracktor Green em campo aberto' },
    ],
    highlight: true,
  },
  {
    id: 'SE-35',
    name: 'SE-35',
    fullName: 'Mini Escavadora Compacta',
    category: 'Escavação',
    tag: 'COMPACTA',
    tagColor: '#4CAF50',
    application: 'Fundações, valas, obras civis de pequeno porte e espaços confinados',
    benefit: 'Alta potência em espaço reduzido — acessa onde retros convencionais não chegam',
    specs: ['3.5t', '360° giro', 'Balde 0.11m³', 'Profund. 3.2m'],
    gallery: [
      { file: 'se35-cabine', alt: 'Mini escavadora Tracktor Green com cabine fechada em pátio industrial' },
      { file: 'se35-canopy-preta', alt: 'Mini escavadora Tracktor Green preta com canopy — vista de estúdio', studio: true },
      { file: 'se35-canopy-verde', alt: 'Mini escavadora Tracktor Green verde com canopy em rodovia' },
    ],
    highlight: false,
  },
  {
    id: 'WZ3CX',
    name: 'WZ3CX',
    fullName: 'Retroescavadora Versátil',
    category: 'Escavação',
    tag: 'VERSÁTIL',
    tagColor: '#4CAF50',
    application: 'Escavação, carregamento e transporte em obras civis e agrícolas',
    benefit: 'Dupla função — carrega na frente e escava atrás — máxima utilidade por equipamento',
    specs: ['Loader frontal', 'Retroescav 4.5m', 'Estabilizadores', 'Peso 7.2t'],
    img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=75',
    highlight: false,
  },
  {
    id: 'SZ950',
    name: 'SZ950',
    fullName: 'Carregadora de Rodas',
    category: 'Transporte',
    tag: 'ALTA CAPACIDADE',
    tagColor: '#4CAF50',
    application: 'Carregamento de caminhões, movimentação de materiais a granel em obras e pedreiras',
    benefit: 'Mobilidade em rodas com balde de alta capacidade — produtividade superior',
    specs: ['Cap 0.7m³', 'Motor 52hp', 'Rodas todo-terreno', 'Peso 3.8t'],
    img: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&q=75',
    highlight: false,
  },
  {
    id: 'SH70',
    name: 'SH70',
    fullName: 'Skid Steer Multifuncional',
    category: 'Transporte',
    tag: 'MULTIFUNCIONAL',
    tagColor: '#FF8A00',
    application: 'Escavação, nivelamento, transporte e demolição em espaços restritos',
    benefit: 'Direção deslizante para máxima manobrabilidade — troca de acessórios em 60s',
    specs: ['70hp', 'Carga 800kg', '+20 acessórios', 'Direção deslizante'],
    img: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=75',
    highlight: false,
  },
  {
    id: 'SZJ35',
    name: 'SZJ35',
    fullName: 'Betoneira Autocarregável',
    category: 'Transporte',
    tag: 'AUTOCARREGÁVEL',
    tagColor: '#4CAF50',
    application: 'Produção e transporte de concreto em obras isoladas e de difícil acesso',
    benefit: 'Independência logística — produz, carrega e transporta sem infraestrutura externa',
    specs: ['3.5m³', 'Autocarregável', '4x4', 'Motor diesel'],
    img: 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?w=600&q=75',
    highlight: false,
  },
  {
    id: 'SY-1200',
    name: 'SY-1200',
    fullName: 'Rolo Compactador',
    category: 'Compactação',
    tag: 'COMPACTAÇÃO',
    tagColor: '#4CAF50',
    application: 'Compactação de solos, bases de pavimentação e aterros compactados',
    benefit: 'Vibração controlada e alta eficiência de compactação por passada',
    specs: ['1.2t', 'Vibratório', 'Largura 700mm', 'Motor Kohler'],
    gallery: [
      { file: 'sy1200-patio', alt: 'Rolo compactador tandem Tracktor Green em pátio asfaltado' },
    ],
    highlight: false,
  },
  {
    id: 'YH-500',
    name: 'YH-500',
    fullName: 'Mini Dumper de Esteiras',
    category: 'Transporte',
    tag: 'ESTEIRAS',
    tagColor: '#4CAF50',
    application: 'Transporte de materiais em terrenos sem acesso para equipamentos maiores',
    benefit: 'Esteiras garantem acesso a terrenos molhados, inclinados e sem pavimento',
    specs: ['500kg', 'Esteiras borracha', 'Caçamba basculante', 'Motor Honda'],
    gallery: [
      { file: 'yh500-dumper', alt: 'Mini dumper de esteiras Tracktor Green com pá autocarregável — vista de estúdio', studio: true },
    ],
    highlight: false,
  },
  {
    id: 'TZ-12',
    name: 'TZ-12',
    fullName: 'Trator Agrícola Compacto',
    category: 'Corte e Manutenção',
    tag: 'AGRÍCOLA',
    tagColor: '#4CAF50',
    application: 'Lavouras compactas, pomares, pastagens e manutenção de propriedades rurais',
    benefit: 'Compacto para espaços restritos, potente para trabalho pesado em campo',
    specs: ['12hp', '4x4', 'PTO traseiro', 'Implementos múltiplos'],
    img: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=600&q=75',
    highlight: false,
  },
  {
    id: 'CPC30',
    name: 'CPC30',
    fullName: 'Empilhador Industrial',
    category: 'Elevação',
    tag: 'CARGA PESADA',
    tagColor: '#FF8A00',
    application: 'Movimentação vertical de cargas em armazéns, portos e centros de distribuição',
    benefit: 'Capacidade de 3 toneladas com acionamento a contrabalancear para alta estabilidade',
    specs: ['3t', 'Altura 4.5m', 'Motor 4cil', 'Mastro triplex'],
    img: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&q=75',
    highlight: false,
  },
]


const PHOTO_BASE = '/equipamentos/'

/**
 * Normaliza as imagens de um equipamento.
 * - gallery: fotos próprias da marca (public/equipamentos, WebP 640px + full)
 * - img: imagem ilustrativa de banco (placeholder até chegar a foto oficial)
 */
function getImages(eq) {
  if (eq.gallery?.length) {
    return eq.gallery.map((g) => ({
      thumb: `${PHOTO_BASE}${g.file}-640.webp`,
      full: `${PHOTO_BASE}${g.file}.webp`,
      alt: g.alt,
      studio: !!g.studio,
      own: true,
    }))
  }
  return [{ thumb: eq.img, full: eq.img, alt: eq.fullName, studio: false, own: false }]
}

/** Estilo do <img>: estúdio (fundo branco) é contido; foto própria sem filtro; banco é escurecido. */
function imgStyle(image, dim) {
  if (image.studio) return { objectFit: 'contain', padding: '8px' }
  if (image.own) return { objectFit: 'cover', filter: dim ? 'brightness(0.85)' : 'none' }
  return { objectFit: 'cover', filter: dim ? 'brightness(0.6) saturate(0.5)' : 'brightness(0.7) saturate(0.6)' }
}

const STUDIO_BG = 'linear-gradient(180deg, #F4F5F3 0%, #E5E5E5 100%)'

function IllustrativeBadge() {
  return (
    <span
      className="absolute bottom-2 right-2 px-1.5 py-0.5"
      style={{
        fontFamily: 'Space Mono',
        fontSize: '7px',
        letterSpacing: '0.12em',
        color: 'rgba(230,230,234,0.75)',
        background: 'rgba(12,15,12,0.6)',
        borderRadius: '2px',
      }}
    >
      IMAGEM ILUSTRATIVA
    </span>
  )
}

export default function Equipment() {
  const [filter, setFilter] = useState('Todos')
  const [selected, setSelected] = useState(null)
  const headerRef = useRef(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle('visible', e.isIntersecting)),
      { threshold: 0.1 }
    )
    if (headerRef.current) observer.observe(headerRef.current)
    return () => observer.disconnect()
  }, [])

  const filtered = filter === 'Todos' ? EQUIPMENT : EQUIPMENT.filter((e) => e.category === filter)

  return (
    <section
      id="equipamentos"
      className="relative py-24 lg:py-32"
      style={{ background: 'var(--tg-bg0)' }}
    >
      {/* Brand accent top border */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(to right, transparent, rgba(76,175,80,0.3), transparent)' }} />

      {/* Corner arc decoration */}
      <div className="absolute top-0 right-0 w-64 h-64 opacity-10 pointer-events-none">
        <svg viewBox="0 0 256 256" fill="none">
          <circle cx="256" cy="0" r="200" stroke="#4CAF50" strokeWidth="1" />
          <circle cx="256" cy="0" r="150" stroke="#4CAF50" strokeWidth="1" />
          <circle cx="256" cy="0" r="100" stroke="#4CAF50" strokeWidth="1" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-5 lg:px-8">
        {/* Header */}
        <div ref={headerRef} className="section-fade mb-10">
          <div className="flex items-center gap-3 mb-4">
            <div style={{ width: '32px', height: '2px', background: 'var(--tg-green-strong)' }} />
            <span style={{ fontFamily: 'Space Mono', fontSize: '10px', color: 'var(--tg-green)', letterSpacing: '0.2em' }}>
              CATÁLOGO OPERACIONAL
            </span>
          </div>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <h2
              className="font-black uppercase leading-none"
              style={{
                fontFamily: 'Barlow Condensed',
                fontSize: 'clamp(36px, 5vw, 64px)',
                color: 'var(--tg-text0)',
                lineHeight: '0.95',
              }}
            >
              Frota de
              <br />
              <span style={{ color: 'var(--tg-green)' }}>Equipamentos</span>
            </h2>
            <p className="max-w-md text-sm leading-relaxed" style={{ color: 'var(--tg-text2)' }}>
              10 plataformas operacionais projetadas para cobrir toda a cadeia de
              manutenção territorial — do corte ao transporte, da escavação à compactação.
            </p>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex flex-wrap gap-2 mb-8 scroll-x overflow-x-auto pb-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className="flex-shrink-0 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition-all duration-200"
              style={{
                fontFamily: 'Barlow Condensed',
                letterSpacing: '0.1em',
                background: filter === cat ? 'var(--tg-green)' : 'transparent',
                color: filter === cat ? 'var(--tg-bg0)' : 'var(--tg-text3)',
                border: filter === cat ? '1px solid var(--tg-green)' : '1px solid var(--tg-border-card)',
                borderRadius: '2px',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Equipment grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((eq) => (
            <EquipmentCard
              key={eq.id}
              eq={eq}
              onSelect={() => setSelected(eq)}
            />
          ))}
        </div>

        {/* CTA strip */}
        <div
          className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 p-6"
          style={{
            background: 'rgba(76,175,80,0.06)',
            border: '1px solid rgba(76,175,80,0.2)',
            borderRadius: '4px',
          }}
        >
          <div>
            <p className="font-bold text-lg uppercase" style={{ fontFamily: 'Barlow Condensed', color: 'var(--tg-text0)', letterSpacing: '0.05em' }}>
              Precisa de um equipamento específico?
            </p>
            <p className="text-sm" style={{ color: 'var(--tg-text3)' }}>
              Nossa equipe monta a configuração ideal para sua operação.
            </p>
          </div>
          <button
            onClick={() => document.querySelector('#contato')?.scrollIntoView({ behavior: 'smooth' })}
            className="flex-shrink-0 flex items-center gap-2 px-6 py-3 font-semibold uppercase tracking-wider transition-all"
            style={{
              fontFamily: 'Barlow Condensed',
              letterSpacing: '0.1em',
              background: 'var(--tg-green)',
              color: 'var(--tg-bg0)',
              border: 'none',
              borderRadius: '2px',
              fontSize: '13px',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.85' }}
            onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
          >
            Falar com especialista
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Detail modal */}
      {selected && (
        <EquipmentModal key={selected.id} eq={selected} onClose={() => setSelected(null)} />
      )}
    </section>
  )
}

function EquipmentCard({ eq, onSelect }) {
  const images = getImages(eq)
  const cover = images[0]
  return (
    <div
      className="card-lift flex flex-col cursor-pointer"
      style={{
        background: 'var(--tg-bg2)',
        border: '1px solid var(--tg-border)',
        borderRadius: '4px',
        overflow: 'hidden',
      }}
      onClick={onSelect}
    >
      {/* Image */}
      <div className="relative h-44 overflow-hidden" style={{ background: cover.studio ? STUDIO_BG : '#0C0F0C' }}>
        <img
          src={cover.thumb}
          decoding="async"
          onError={(e) => { e.currentTarget.style.visibility = 'hidden' }}
          alt={cover.alt}
          className="w-full h-full transition-transform duration-500 hover:scale-105"
          style={imgStyle(cover)}
          loading="lazy"
        />
        {/* Overlay gradient */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: cover.studio
            ? 'linear-gradient(to top, rgba(25,31,26,0.35) 0%, transparent 30%)'
            : 'linear-gradient(to top, rgba(25,31,26,0.9) 0%, transparent 50%)' }}
        />
        {!cover.own && <IllustrativeBadge />}
        {images.length > 1 && (
          <span
            className="absolute bottom-2 left-3 px-1.5 py-0.5"
            style={{ fontFamily: 'Space Mono', fontSize: '8px', letterSpacing: '0.12em', color: '#F0F0F0', background: 'rgba(12,15,12,0.6)', borderRadius: '2px' }}
          >
            {images.length} FOTOS
          </span>
        )}
        {/* Tag */}
        <div className="absolute top-3 left-3">
          <span
            className="px-2 py-0.5 text-xs tracking-widest"
            style={{
              fontFamily: 'Space Mono',
              background: `${eq.tagColor}20`,
              border: `1px solid ${eq.tagColor}60`,
              color: eq.tagColor,
              borderRadius: '2px',
              fontSize: '8px',
              letterSpacing: '0.15em',
            }}
          >
            {eq.tag}
          </span>
        </div>
        {/* Model badge */}
        <div className="absolute bottom-3 right-3">
          <span
            style={{
              fontFamily: 'Barlow Condensed',
              fontSize: '22px',
              fontWeight: 900,
              color: 'rgba(230,230,234,0.15)',
              letterSpacing: '-0.02em',
            }}
          >
            {eq.id}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5">
        <div className="mb-3">
          <span
            className="text-xs uppercase tracking-wider"
            style={{ fontFamily: 'Space Mono', color: 'var(--tg-text3)', fontSize: '9px' }}
          >
            {eq.category}
          </span>
          <h3
            className="text-xl font-black uppercase mt-0.5"
            style={{ fontFamily: 'Barlow Condensed', color: 'var(--tg-text0)', letterSpacing: '0.05em' }}
          >
            {eq.name}
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--tg-text2)' }}>
            {eq.fullName}
          </p>
        </div>

        <p className="text-xs leading-relaxed mb-4 flex-1" style={{ color: 'var(--tg-text3)' }}>
          {eq.application}
        </p>

        {/* Spec chips */}
        <div className="flex flex-wrap gap-1 mb-4">
          {eq.specs.map((s) => (
            <span
              key={s}
              className="px-2 py-0.5"
              style={{
                fontFamily: 'Space Mono',
                fontSize: '8px',
                background: 'var(--tg-bg4)',
                border: '1px solid var(--tg-border-card)',
                color: 'var(--tg-text2)',
                borderRadius: '2px',
                letterSpacing: '0.05em',
              }}
            >
              {s}
            </span>
          ))}
        </div>

        {/* Benefit highlight */}
        <div
          className="p-3 mb-4"
          style={{
            background: 'var(--tg-green-dim)',
            border: '1px solid var(--tg-border)',
            borderRadius: '2px',
          }}
        >
          <p className="text-xs leading-relaxed" style={{ color: 'var(--tg-text2)' }}>
            <span style={{ color: 'var(--tg-green)', fontFamily: 'Space Mono', fontSize: '8px', letterSpacing: '0.1em' }}>
              DIFERENCIAL ▸{' '}
            </span>
            {eq.benefit}
          </p>
        </div>

        {/* CTA */}
        <button
          className="flex items-center justify-between w-full px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all duration-200 group"
          style={{
            fontFamily: 'Barlow Condensed',
            letterSpacing: '0.1em',
            background: 'transparent',
            color: 'var(--tg-green)',
            border: '1px solid var(--tg-border)',
            borderRadius: '2px',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--tg-green-dim)'; e.currentTarget.style.borderColor = 'var(--tg-green)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'var(--tg-border)' }}
        >
          Ver detalhes
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}

function EquipmentModal({ eq, onClose }) {
  const images = getImages(eq)
  const [index, setIndex] = useState(0)
  const current = images[index] ?? images[0]
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(12,15,12,0.92)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <div
        data-lenis-prevent
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        style={{
          background: 'var(--tg-bg2)',
          border: '1px solid var(--tg-border)',
          borderRadius: '4px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image */}
        <div className="relative h-64 sm:h-80 overflow-hidden" style={{ background: current.studio ? STUDIO_BG : '#0C0F0C' }}>
          <img
            key={current.full}
            src={current.full}
            decoding="async"
            onError={(e) => { e.currentTarget.style.visibility = 'hidden' }}
            alt={current.alt}
            className="w-full h-full"
            style={imgStyle(current, true)}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: current.studio
              ? 'linear-gradient(to top, rgba(25,31,26,0.5) 0%, transparent 25%)'
              : 'linear-gradient(to top, rgba(25,31,26,1) 0%, transparent 60%)' }}
          />
          {!current.own && <IllustrativeBadge />}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center"
            style={{ background: 'var(--tg-bg2)', border: '1px solid var(--tg-border-card)', borderRadius: '2px', color: 'var(--tg-text2)' }}
          >
            ✕
          </button>
          <div className="absolute bottom-4 left-6">
            <span
              style={{
                fontFamily: 'Barlow Condensed',
                fontSize: '56px',
                fontWeight: 900,
                color: 'rgba(230,230,234,0.12)',
                lineHeight: 1,
              }}
            >
              {eq.id}
            </span>
          </div>
        </div>

        {images.length > 1 && (
          <div className="flex gap-2 px-6 pt-4 overflow-x-auto scroll-x" role="tablist" aria-label={`Fotos do ${eq.name}`}>
            {images.map((im, k) => (
              <button
                key={im.full}
                role="tab"
                aria-selected={k === index}
                aria-label={`Foto ${k + 1} de ${images.length}`}
                onClick={() => setIndex(k)}
                className="flex-shrink-0 w-20 h-14 overflow-hidden transition-opacity"
                style={{
                  background: im.studio ? STUDIO_BG : '#0C0F0C',
                  border: `1px solid ${k === index ? 'var(--tg-green)' : 'var(--tg-border-card)'}`,
                  borderRadius: '2px',
                  opacity: k === index ? 1 : 0.6,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <img
                  src={im.thumb}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full"
                  style={{ objectFit: im.studio ? 'contain' : 'cover' }}
                />
              </button>
            ))}
          </div>
        )}

        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <span style={{ fontFamily: 'Space Mono', fontSize: '9px', color: 'var(--tg-text3)', letterSpacing: '0.15em' }}>
                {eq.category}
              </span>
              <h3
                className="text-3xl font-black uppercase"
                style={{ fontFamily: 'Barlow Condensed', color: 'var(--tg-text0)', letterSpacing: '0.05em' }}
              >
                {eq.name} — {eq.fullName}
              </h3>
            </div>
            <span
              className="px-2 py-1 text-xs ml-4 flex-shrink-0"
              style={{
                fontFamily: 'Space Mono',
                background: `${eq.tagColor}20`,
                border: `1px solid ${eq.tagColor}60`,
                color: eq.tagColor,
                borderRadius: '2px',
                fontSize: '8px',
                letterSpacing: '0.15em',
              }}
            >
              {eq.tag}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <InfoBlock label="APLICAÇÃO PRINCIPAL" value={eq.application} />
            <InfoBlock label="DIFERENCIAL OPERACIONAL" value={eq.benefit} highlight />
          </div>

          <div className="mb-6">
            <span style={{ fontFamily: 'Space Mono', fontSize: '9px', color: 'var(--tg-green)', letterSpacing: '0.15em', display: 'block', marginBottom: '8px' }}>
              ESPECIFICAÇÕES TÉCNICAS
            </span>
            <div className="flex flex-wrap gap-2">
              {eq.specs.map((s) => (
                <span
                  key={s}
                  className="px-3 py-1.5"
                  style={{
                    fontFamily: 'Space Mono',
                    fontSize: '10px',
                    background: 'var(--tg-bg4)',
                    border: '1px solid var(--tg-border-card)',
                    color: 'var(--tg-text1)',
                    borderRadius: '2px',
                    letterSpacing: '0.05em',
                  }}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={() => { onClose(); document.querySelector('#contato')?.scrollIntoView({ behavior: 'smooth' }) }}
            className="w-full flex items-center justify-center gap-2 py-3.5 font-semibold uppercase tracking-wider transition-all"
            style={{
              fontFamily: 'Barlow Condensed',
              letterSpacing: '0.12em',
              background: 'var(--tg-green-strong)',
              color: 'var(--tg-text0)',
              border: '1px solid var(--tg-green)',
              borderRadius: '2px',
              fontSize: '14px',
            }}
          >
            Solicitar Proposta para {eq.name}
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}

function InfoBlock({ label, value, highlight }) {
  return (
    <div
      className="p-3"
      style={{
        background: highlight ? 'var(--tg-green-dim)' : 'var(--tg-bg4)',
        border: `1px solid ${highlight ? 'var(--tg-border)' : 'var(--tg-border-card)'}`,
        borderRadius: '2px',
      }}
    >
      <span style={{ fontFamily: 'Space Mono', fontSize: '8px', color: highlight ? 'var(--tg-green)' : 'var(--tg-text3)', letterSpacing: '0.15em', display: 'block', marginBottom: '6px' }}>
        {label}
      </span>
      <p className="text-xs leading-relaxed" style={{ color: 'var(--tg-text2)' }}>{value}</p>
    </div>
  )
}
