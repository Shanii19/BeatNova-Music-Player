import { useRef, useEffect, memo } from 'react'

/* ── Constants ────────────────────────────────────────────── */
const BAR_COUNT = 60
const BAR_GAP = 2
const MIN_BAR_H = 3

/* ═══════════════════════════════════════════════════════════
   Visualizer — BeatNova canvas audio visualizer
   ═══════════════════════════════════════════════════════════ */
export default memo(function Visualizer({ analyser }) {
  const canvasRef = useRef(null)
  const rafRef = useRef(null)
  const timeRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.scale(dpr, dpr)
    }
    resize()
    window.addEventListener('resize', resize)

    const draw = () => {
      if (document.hidden) {
        rafRef.current = null
        return
      }

      const w = canvas.getBoundingClientRect().width
      const h = canvas.getBoundingClientRect().height
      ctx.clearRect(0, 0, w, h)

      if (analyser) {
        drawBars(ctx, w, h, analyser)
      } else {
        drawIdleWave(ctx, w, h, timeRef.current)
      }

      timeRef.current += 0.015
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
  }, [analyser])

  return (
    <canvas
      ref={canvasRef}
      className="visualizer-canvas"
      aria-hidden="true"
      role="presentation"
      style={{
        width: '100%',
        height: '80px',
        display: 'block',
        borderRadius: '12px',
        background: 'rgba(255, 255, 255, 0.02)',
        border: '1px solid rgba(255, 255, 255, 0.05)'
      }}
    />
  )
})

/* ═══════════════════════════════════════════════════════════
   drawIdleWave — gentle sine wave when no analyser
   ═══════════════════════════════════════════════════════════ */
function drawIdleWave(ctx, w, h, t) {
  const mid = h / 2

  for (let layer = 0; layer < 3; layer++) {
    const freq = 0.012 + layer * 0.005
    const amp = 8 + layer * 6
    const phase = layer * 2.1
    const alpha = 0.25 - layer * 0.05

    ctx.beginPath()
    ctx.strokeStyle = `rgba(59, 130, 246, ${alpha})`
    ctx.lineWidth = 2
    ctx.setLineDash(layer === 2 ? [5, 10] : [])

    for (let x = 0; x <= w; x++) {
      const y = mid + Math.sin(x * freq + t + phase) * amp
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }

    ctx.stroke()
  }
}

/* ═══════════════════════════════════════════════════════════
   drawBars — frequency bar visualization
   ═══════════════════════════════════════════════════════════ */
function drawBars(ctx, w, h, analyser) {
  const bufLen = analyser.frequencyBinCount
  const buf = new Uint8Array(bufLen)
  analyser.getByteFrequencyData(buf)

  const barW = (w - BAR_GAP * (BAR_COUNT - 1)) / BAR_COUNT
  const usableH = h * 0.85
  
  for (let i = 0; i < BAR_COUNT; i++) {
    const idx = Math.floor((i / BAR_COUNT) * bufLen * 0.6)
    const val = buf[idx] / 255
    const barH = Math.max(MIN_BAR_H, val * usableH)

    const x = i * (barW + BAR_GAP)
    const y = usableH - barH
    
    const r = Math.min(barW / 2, 4)
    ctx.beginPath()
    ctx.roundRect(x, y, barW, barH, [r, r, 0, 0])
    ctx.fillStyle = '#3b82f6'
    ctx.fill()
  }
}
