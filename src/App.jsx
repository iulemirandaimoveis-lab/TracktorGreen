import { ReactLenis } from 'lenis/react'
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { ThemeProvider } from './context/ThemeContext'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import BrandTicker from './components/BrandTicker'
import About from './components/About'
import Equipment from './components/Equipment'
import Applications from './components/Applications'
import Telemetry from './components/Telemetry'
import WhyUs from './components/WhyUs'
import Sectors from './components/Sectors'
import Contact from './components/Contact'
import Footer from './components/Footer'

function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0 50%', position: 'fixed', top: 0, left: 0, right: 0, height: 2, zIndex: 60, background: 'linear-gradient(90deg, #4CAF50, #FF8A00)' }}
    />
  )
}

function AppContent() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--tg-bg0)' }}>
      <ScrollProgress />
      <Navbar />
      <main>
        <Hero />
        <BrandTicker />
        <About />
        <Equipment />
        <BrandTicker inverted />
        <Applications />
        <Telemetry />
        <WhyUs />
        <Sectors />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  const reduce = useReducedMotion()
  const content = (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  )
  if (reduce) return content
  return (
    <ReactLenis root options={{ lerp: 0.1, anchors: { offset: -64 } }}>
      {content}
    </ReactLenis>
  )
}
