import { useRef, useEffect, memo } from 'react'

/* ── Config ───────────────────────────────────────────────── */
const COUNT = 120 // Increased for richness

function rand(min, max) {
  return Math.random() * (max - min) + min
}

function makeParticle(w, h) {
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    vx: rand(-0.1, 0.1),
    vy: rand(-0.3, -0.05),
    r: rand(0.5, 2.5),
    phase: Math.random() * Math.PI * 2,
    speed: rand(0.005, 0.02),
    color: Math.random() < 0.7 ? '0,229,255' : '139,92,246', // Cyan or Violet
  }
}

/* ═══════════════════════════════════════════════════════════
   ParticlesBackground — twinkling ambient particles
   ═══════════════════════════════════════════════════════════ */
export default memo(function ParticlesBackground() {
  const canvasRef = useRef(null)
  const particlesRef = useRef([])
  const rafRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      particlesRef.current = Array.from({ length: COUNT }, () =>
        makeParticle(canvas.width, canvas.height)
      )
    }
    resize()
    window.addEventListener('resize', resize)

    const draw = () => {
      if (document.hidden) {
        rafRef.current = null
        return
      }

      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)

      for (const p of particlesRef.current) {
        p.x += p.vx
        p.y += p.vy
        p.phase += p.speed

        if (p.y < -10) {
          p.y = h + 10
          p.x = Math.random() * w
        }
        if (p.x < -10) p.x = w + 10
        if (p.x > w + 10) p.x = -10

        const alpha = 0.1 + 0.4 * ((Math.sin(p.phase) + 1) / 2)
        
        // Draw glow
        ctx.shadowBlur = 15
        ctx.shadowColor = `rgba(${p.color}, ${alpha * 0.5})`
        
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`
        ctx.fill()
      }
      
      ctx.shadowBlur = 0
      rafRef.current = requestAnimationFrame(draw)
    }

    rafRef.current = requestAnimationFrame(draw)

    const handleVisibilityChange = () => {
      if (!document.hidden && !rafRef.current) {
        rafRef.current = requestAnimationFrame(draw)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      cancelAnimationFrame(rafRef.current)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        background: 'linear-gradient(to bottom, #050a18, #000000)',
      }}
    />
  )
})
