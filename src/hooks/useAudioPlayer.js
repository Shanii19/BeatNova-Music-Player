import { useRef, useState, useEffect, useCallback } from 'react'

/* ── Volume persistence key ──────────────────────────────── */
const VOL_KEY = 'ag-vol'

function loadVolume() {
  try {
    const v = parseFloat(localStorage.getItem(VOL_KEY))
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.8
  } catch {
    return 0.8
  }
}

/* ═══════════════════════════════════════════════════════════
   useAudioPlayer — BeatNova audio engine
   ═══════════════════════════════════════════════════════════ */
export default function useAudioPlayer({ songs, currentIdx, setCurrentIdx }) {
  const audioRef = useRef(null)

  /* ── Playback state ─────────────────────────────────────── */
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, _setVolume] = useState(loadVolume)
  const [muted, setMuted] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [loop, setLoop] = useState(false)
  const [crossfade, setCrossfade] = useState(false)
  const [crossfadeDuration, setCrossfadeDuration] = useState(2.5)

  /* ── Loading / buffering / error ──────────────────────────── */
  const [isLoading, setIsLoading] = useState(false)
  const [isBuffering, setIsBuffering] = useState(false)
  const [loadError, setLoadError] = useState(null)

  /* ── Web Audio API refs ─────────────────────────────────── */
  const [analyser, setAnalyser] = useState(null)
  const ctxRef = useRef(null)
  const sourceRef = useRef(null)
  const gainNodeRef = useRef(null)
  const crossfadeTimeoutRef = useRef(null)
  const isSeeking = useRef(false)

  /* ── Load track when currentIdx changes ─────────────────── */
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !songs.length) return

    const song = songs[currentIdx]
    if (!song) return

    audio.src = song.src
    audio.load()

    if (isPlaying) {
      audio.play().catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx, songs])

  /* ── Audio event listeners ──────────────────────────────── */
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const onTimeUpdate = () => {
      if (!isSeeking.current) setCurrentTime(audio.currentTime)
    }
    const onDurationChange = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration)
    }
    const onSeeking = () => { isSeeking.current = true }
    const onSeeked = () => { isSeeking.current = false }
    const onEnded = () => {
      if (loop) {
        audio.currentTime = 0
        audio.play().catch(() => {})
      } else {
        next(true) // true = immediate, don't crossfade out since song is over
      }
    }

    /* ── Loading / buffering / error events ────────────────── */
    const onLoadStart = () => { setIsLoading(true); setLoadError(null) }
    const onCanPlay   = () => { setIsLoading(false) }
    const onWaiting   = () => { setIsBuffering(true) }
    const onPlaying   = () => { setIsBuffering(false); setIsLoading(false) }
    const onError     = () => {
      setIsLoading(false)
      setIsBuffering(false)
      const codes = { 1: 'Aborted', 2: 'Network error', 3: 'Decode error', 4: 'Format not supported' }
      setLoadError(codes[audio.error?.code] || 'Unknown audio error')
    }

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('durationchange', onDurationChange)
    audio.addEventListener('seeking', onSeeking)
    audio.addEventListener('seeked', onSeeked)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('loadstart', onLoadStart)
    audio.addEventListener('canplay', onCanPlay)
    audio.addEventListener('waiting', onWaiting)
    audio.addEventListener('playing', onPlaying)
    audio.addEventListener('error', onError)

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('durationchange', onDurationChange)
      audio.removeEventListener('seeking', onSeeking)
      audio.removeEventListener('seeked', onSeeked)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('loadstart', onLoadStart)
      audio.removeEventListener('canplay', onCanPlay)
      audio.removeEventListener('waiting', onWaiting)
      audio.removeEventListener('playing', onPlaying)
      audio.removeEventListener('error', onError)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop, shuffle, songs.length])

  /* ── Sync volume / mute to audio element ────────────────── */
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = muted ? 0 : volume
  }, [volume, muted])


  /* ══════════════════════════════════════════════════════════
     initAudioCtx — create AudioContext + AnalyserNode once
     ══════════════════════════════════════════════════════════ */
  const initAudioCtx = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return

    if (!ctxRef.current) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        ctxRef.current = new AudioCtx()
      } catch {
        return
      }
    }

    const ctx = ctxRef.current

    /* Create source node ONCE */
    if (!sourceRef.current) {
      const source = ctx.createMediaElementSource(audio)
      const analyserNode = ctx.createAnalyser()
      analyserNode.fftSize = 512
      analyserNode.smoothingTimeConstant = 0.82

      const gainNode = ctx.createGain()
      gainNode.gain.value = 1

      source.connect(analyserNode)
      analyserNode.connect(gainNode)
      gainNode.connect(ctx.destination)

      sourceRef.current = source
      setAnalyser(analyserNode)
      gainNodeRef.current = gainNode
    }

    /* Resume suspended context (autoplay-policy) */
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
  }, [])

  /* ══════════════════════════════════════════════════════════
     Transport controls
     ══════════════════════════════════════════════════════════ */

  const doSwitch = useCallback((action, immediate = false) => {
    const audio = audioRef.current
    const gainNode = gainNodeRef.current
    const ctx = ctxRef.current

    if (crossfadeTimeoutRef.current) {
      clearTimeout(crossfadeTimeoutRef.current)
      crossfadeTimeoutRef.current = null
    }

    if (!audio || !ctx || !gainNode || !crossfade || !isPlaying || immediate) {
      if (gainNode && ctx) {
        gainNode.gain.cancelScheduledValues(ctx.currentTime)
        gainNode.gain.value = 1
      }
      action()
      return
    }

    /* Fade out */
    gainNode.gain.cancelScheduledValues(ctx.currentTime)
    gainNode.gain.setValueAtTime(gainNode.gain.value, ctx.currentTime)
    gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + crossfadeDuration)

    crossfadeTimeoutRef.current = setTimeout(() => {
      crossfadeTimeoutRef.current = null
      action()
      
      /* Fade in */
      if (ctx.state === 'suspended') ctx.resume()
      gainNode.gain.cancelScheduledValues(ctx.currentTime)
      gainNode.gain.setValueAtTime(0, ctx.currentTime)
      gainNode.gain.linearRampToValueAtTime(1, ctx.currentTime + crossfadeDuration)
    }, crossfadeDuration * 1000)
  }, [crossfade, crossfadeDuration, isPlaying])

  const play = useCallback(async () => {
    const audio = audioRef.current
    if (!audio) return
    initAudioCtx()

    const ctx = ctxRef.current
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume().catch(() => {})
    }

    try {
      await audio.play()
      setIsPlaying(true)
    } catch (e) {
      if (e.name !== 'AbortError') {
        // Autoplay blocked or playback failed
      }
      setIsPlaying(false)
    }
  }, [initAudioCtx])

  const pause = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    setIsPlaying(false)
  }, [])

  const togglePlay = useCallback(() => {
    isPlaying ? pause() : play()
  }, [isPlaying, pause, play])

  const next = useCallback((immediate = false) => {
    if (!songs.length) return
    const isImmediate = typeof immediate === 'boolean' ? immediate : false
    doSwitch(() => {
      if (shuffle) {
        let r
        do { r = Math.floor(Math.random() * songs.length) } while (r === currentIdx && songs.length > 1)
        setCurrentIdx(r)
      } else {
        setCurrentIdx((currentIdx + 1) % songs.length)
      }
    }, isImmediate)
  }, [songs.length, shuffle, currentIdx, setCurrentIdx, doSwitch])

  const prev = useCallback((immediate = false) => {
    const audio = audioRef.current
    if (!audio || !songs.length) return
    const isImmediate = typeof immediate === 'boolean' ? immediate : false
    doSwitch(() => {
      if (audio.currentTime > 3) {
        audio.currentTime = 0
      } else {
        setCurrentIdx((currentIdx - 1 + songs.length) % songs.length)
      }
    }, isImmediate)
  }, [songs.length, currentIdx, setCurrentIdx, doSwitch])

  const seek = useCallback((ratio) => {
    const audio = audioRef.current
    if (!audio || !Number.isFinite(duration)) return
    audio.currentTime = ratio * duration
  }, [duration])

  /* ── Volume controls ────────────────────────────────────── */
  const setVolume = useCallback((v) => {
    const clamped = Math.max(0, Math.min(1, v))
    _setVolume(clamped)
    localStorage.setItem(VOL_KEY, String(clamped))
    const audio = audioRef.current
    if (audio) audio.volume = muted ? 0 : clamped
  }, [muted])

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m
      const audio = audioRef.current
      if (audio) audio.volume = next ? 0 : volume
      return next
    })
  }, [volume])

  const toggleShuffle = useCallback(() => setShuffle((s) => !s), [])
  const toggleLoop = useCallback(() => setLoop((l) => !l), [])

  /* ── MediaSession API (OS media controls) ──────────────── */
  const current = songs[currentIdx]

  useEffect(() => {
    if (!('mediaSession' in navigator)) return

    navigator.mediaSession.metadata = new MediaMetadata({
      title:  current?.title  || 'Unknown Track',
      artist: current?.artist || 'Unknown Artist',
      album:  'Antigravity Player',
      artwork: [
        { src: '/og-image.png', sizes: '512x512', type: 'image/png' }
      ]
    })

    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, isPlaying])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return

    const seekTo = (details) => {
      if (details.seekTime != null && Number.isFinite(duration) && duration > 0) {
        seek(details.seekTime / duration)
      }
    }

    const seekBackward = () => {
      const audio = audioRef.current
      if (audio) audio.currentTime = Math.max(0, audio.currentTime - 10)
    }

    const seekForward = () => {
      const audio = audioRef.current
      if (audio) audio.currentTime = Math.min(duration || 0, audio.currentTime + 10)
    }

    try {
      navigator.mediaSession.setActionHandler('play', play)
      navigator.mediaSession.setActionHandler('pause', pause)
      navigator.mediaSession.setActionHandler('nexttrack', () => next())
      navigator.mediaSession.setActionHandler('previoustrack', () => prev())
      navigator.mediaSession.setActionHandler('seekto', seekTo)
      navigator.mediaSession.setActionHandler('seekbackward', seekBackward)
      navigator.mediaSession.setActionHandler('seekforward', seekForward)
    } catch {}

    return () => {
      try {
        navigator.mediaSession.setActionHandler('play', null)
        navigator.mediaSession.setActionHandler('pause', null)
        navigator.mediaSession.setActionHandler('nexttrack', null)
        navigator.mediaSession.setActionHandler('previoustrack', null)
        navigator.mediaSession.setActionHandler('seekto', null)
        navigator.mediaSession.setActionHandler('seekbackward', null)
        navigator.mediaSession.setActionHandler('seekforward', null)
      } catch {}
    }
  }, [play, pause, next, prev, seek, duration])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    if (!Number.isFinite(duration) || duration <= 0) return
    try {
      navigator.mediaSession.setPositionState({
        duration: duration,
        playbackRate: 1,
        position: Math.min(currentTime, duration),
      })
    } catch {}
  }, [currentTime, duration])

  return {
    audioRef,
    isPlaying,
    currentTime,
    duration,
    volume,
    muted,
    shuffle,
    loop,
    analyser,
    play,
    pause,
    togglePlay,
    next,
    prev,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleLoop,
    crossfade,
    setCrossfade,
    crossfadeDuration,
    setCrossfadeDuration,
    isLoading,
    isBuffering,
    loadError,
    setLoadError,
  }
}
