import { useState, useRef, useCallback, useEffect, useMemo, memo } from 'react'
import './SeekBar.css'

/* ── Constants ────────────────────────────────────────────── */
const NUM_BARS = 200
const BAR_H = 40

/* ── Time formatter ──────────────────────────────────────── */
function fmt(s) {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

/* ── Downsample audio to NUM_BARS peaks ──────────────────── */
function extractPeaks(channelData, bars) {
  const step = Math.floor(channelData.length / bars)
  const peaks = new Float32Array(bars)
  for (let i = 0; i < bars; i++) {
    let max = 0
    const start = i * step
    const end = Math.min(start + step, channelData.length)
    for (let j = start; j < end; j++) {
      const v = Math.abs(channelData[j])
      if (v > max) max = v
    }
    peaks[i] = max
  }
  return peaks
}

/* ═══════════════════════════════════════════════════════════
   SeekBar — Waveform-based seek bar
   ═══════════════════════════════════════════════════════════ */
export default memo(function SeekBar({
  duration = 0,
  currentTime = 0,
  onSeek,
  audioUrl,
  isLoading = false,
}) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const [peaks, setPeaks] = useState(null)
  const [hovered, setHovered] = useState(false)
  const [hoverRatio, setHoverRatio] = useState(0)
  const [dragging, setDragging] = useState(false)
  const isDragging = useRef(false)
  const decodeCacheRef = useRef('')

  /* ── Decode audio into peaks when src changes ──────────── */
  useEffect(() => {
    if (!audioUrl || audioUrl === decodeCacheRef.current) return
    decodeCacheRef.current = audioUrl

    let cancelled = false

    ;(async () => {
      try {
        const resp = await fetch(audioUrl)
        const buf = await resp.arrayBuffer()
        const actx = new (window.AudioContext || window.webkitAudioContext)()
        const decoded = await actx.decodeAudioData(buf)
        actx.close()
        if (cancelled) return
        const mono = decoded.getChannelData(0)
        setPeaks(extractPeaks(mono, NUM_BARS))
      } catch {
        /* CORS or decode error → generate gentle fake waveform */
        if (cancelled) return
        const fake = new Float32Array(NUM_BARS)
        for (let i = 0; i < NUM_BARS; i++) {
          fake[i] = 0.15 + 0.45 * Math.sin((i / NUM_BARS) * Math.PI)
                    + 0.15 * Math.sin((i / NUM_BARS) * Math.PI * 3.7)
        }
        setPeaks(fake)
      }
    })()

    return () => { cancelled = true }
  }, [audioUrl])

  /* ── Draw waveform on canvas each frame ────────────────── */
  const ratio = dragging ? hoverRatio : (duration > 0 ? currentTime / duration : 0)

  useEffect(() => {
    const cvs = canvasRef.current
    if (!cvs) return
    const ctx = cvs.getContext('2d')

    const rect = cvs.parentElement.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    const w = rect.width
    const h = BAR_H
    cvs.width = w * dpr
    cvs.height = h * dpr
    cvs.style.width = `${w}px`
    cvs.style.height = `${h}px`
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)

    if (!cvs || !peaks || peaks.length === 0) return

    const barW = w / NUM_BARS
    const midY = h / 2
    const maxH = midY - 2

    for (let i = 0; i < NUM_BARS; i++) {
      const barH = Math.max(1, peaks[i] * maxH)
      const x = i * barW
      const playIdx = ratio * NUM_BARS

      if (i < playIdx) {
        ctx.fillStyle = 'rgba(0,229,255,0.9)'
      } else {
        ctx.fillStyle = 'rgba(0,229,255,0.15)'
      }

      /* Top half (going up from center) */
      ctx.fillRect(x + 0.5, midY - barH, barW - 1, barH)
      /* Bottom half (mirror) */
      ctx.fillRect(x + 0.5, midY, barW - 1, barH)
    }

    /* ── Playhead line ──────────────────────────────────── */
    const px = ratio * w
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(px - 0.5, 0, 1, h)
  }, [peaks, ratio])

  /* ── Resize observer ───────────────────────────────────── */
  useEffect(() => {
    const cvs = canvasRef.current
    if (!cvs) return
    const observer = new ResizeObserver(() => {
      /* Trigger redraw by forcing a state update */
      setPeaks((p) => (p ? new Float32Array(p) : p))
    })
    observer.observe(cvs.parentElement)
    return () => observer.disconnect()
  }, [])

  const getRatioFromX = useCallback((clientX) => {
    const rect = wrapRef.current.getBoundingClientRect()
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  }, [])

  const getRatio = useCallback((e) => getRatioFromX(e.clientX), [getRatioFromX])

  const handlePointerDown = useCallback(
    (e) => {
      isDragging.current = true
      setDragging(true)
      e.currentTarget.setPointerCapture(e.pointerId)
      const r = getRatio(e)
      setHoverRatio(r)
    },
    [getRatio]
  )

  const handlePointerMove = useCallback(
    (e) => {
      const r = getRatio(e)
      setHoverRatio(r)
    },
    [getRatio]
  )

  const handlePointerUp = useCallback((e) => {
    if (isDragging.current) {
      isDragging.current = false
      setDragging(false)
      const r = getRatio(e)
      onSeek?.(r)
    }
  }, [getRatio, onSeek])

  /* ── Touch event handlers (mobile) ─────────────────────── */
  const handleTouchStart = useCallback((e) => {
    e.preventDefault()
    isDragging.current = true
    setDragging(true)
    setHovered(true)
    const r = getRatioFromX(e.touches[0].clientX)
    setHoverRatio(r)
  }, [getRatioFromX])

  const handleTouchMove = useCallback((e) => {
    e.preventDefault()
    if (!isDragging.current) return
    const r = getRatioFromX(e.touches[0].clientX)
    setHoverRatio(r)
  }, [getRatioFromX])

  const handleTouchEnd = useCallback((e) => {
    e.preventDefault()
    if (!isDragging.current) return
    isDragging.current = false
    setDragging(false)
    setHovered(false)
    const r = getRatioFromX(e.changedTouches[0].clientX)
    onSeek?.(r)
  }, [getRatioFromX, onSeek])

  /* ── Hover tooltip time ────────────────────────────────── */
  const hoverTime = useMemo(
    () => fmt(hoverRatio * duration),
    [hoverRatio, duration]
  )

  return (
    <div
      className="seekbar"
      role="slider"
      aria-label="Seek audio"
      aria-valuemin={0}
      aria-valuemax={Math.floor(duration)}
      aria-valuenow={Math.floor(currentTime)}
      aria-valuetext={`${fmt(currentTime)} of ${fmt(duration)}`}
      tabIndex={0}
      onKeyDown={(e) => {
        const dur = duration || 1;
        if (e.key === 'ArrowRight') onSeek?.(Math.min(1, (currentTime + 5) / dur));
        if (e.key === 'ArrowLeft') onSeek?.(Math.max(0, (currentTime - 5) / dur));
      }}
    >
      <div
        className={`seekbar__wave${hovered || dragging ? ' seekbar__wave--active' : ''}`}
        ref={wrapRef}
        style={{ touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={(e) => { 
          setHovered(false)
          handlePointerUp(e)
        }}
      >
        <canvas ref={canvasRef} />

        {/* Hover tooltip */}
        {(hovered || dragging) && (
          <div
            className="seekbar__tooltip"
            style={{ left: `${hoverRatio * 100}%` }}
          >
            {hoverTime}
          </div>
        )}

        {/* Shimmer overlay when loading */}
        {isLoading && <div className="seekbar__shimmer" />}
      </div>

      {/* Time labels */}
      <div className="seekbar__times">
        <span>{fmt(currentTime)}</span>
        <span>{fmt(duration)}</span>
      </div>
    </div>
  )
})
