import { useEffect, useRef } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'

/** Anima a parte numérica de valores como "10+", "94%" ou "128.4h"; mantém textos como "IoT". */
export default function CountUp({ value, duration = 1.6, className, style }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  useEffect(() => {
    const match = String(value).match(/^(\D*)(\d+(?:[.,]\d+)?)(.*)$/)
    if (!match || !inView || reduce || !ref.current) return
    const [, pre, num, post] = match
    const decimals = num.includes('.') ? num.split('.')[1].length : 0
    const target = parseFloat(num)
    const controls = animate(0, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = `${pre}${v.toFixed(decimals)}${post}`
      },
    })
    return () => controls.stop()
  }, [inView, reduce, duration, value])

  return (
    <span ref={ref} className={className} style={style}>
      {value}
    </span>
  )
}
