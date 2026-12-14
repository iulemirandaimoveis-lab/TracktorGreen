import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'

const TerrainScene = lazy(() => import('../three/TerrainScene'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=1800&q=80'

/** Fundo do hero: terreno 3D quando há WebGL; imagem tratada como fallback. */
export default function HeroBackdrop() {
  const ref = useRef(null)
  const [webgl] = useState(() => typeof window !== 'undefined' && hasWebGL())
  const [visible, setVisible] = useState(true)
  const still = useReducedMotion() ?? false

  // pausa o canvas quando o hero sai da tela (GPU/bateria)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '100px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const image = (
    <div
      className="absolute inset-0"
      style={{
        backgroundImage: `url('${FALLBACK_IMG}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center 40%',
        filter: 'brightness(0.25) saturate(0.3)',
      }}
    />
  )

  return (
    <div ref={ref} className="absolute inset-0 z-0" aria-hidden="true" style={{ background: '#050806' }}>
      {webgl ? (
        <Suspense fallback={null}>{visible && <TerrainScene still={still} />}</Suspense>
      ) : (
        image
      )}
    </div>
  )
}
