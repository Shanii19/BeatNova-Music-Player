import { useState, useEffect, useCallback } from 'react'

/* ── Tiny unique-id helper ───────────────────────────────── */
export const uid = () => Math.random().toString(36).slice(2, 10)

/* ── Demo tracks (fallback) ──────────────────────────────── */
const DEMO_SONGS = []

/* ── Storage key ─────────────────────────────────────────── */
const STORAGE_KEY = 'ag-songs'

export default function usePlaylist() {
  const [songs, setSongs] = useState(() => {
    try {
      const saved = localStorage.getItem('ag-songs')
      return saved ? JSON.parse(saved) : DEMO_SONGS
    } catch {
      return DEMO_SONGS
    }
  })
  const [currentIdx, setCurrentIdx] = useState(0)

  /* ── Auto-save to localStorage (filter out blob: URLs) ── */
  useEffect(() => {
    const toSave = songs.filter(s => !s.src?.startsWith('blob:'))
    localStorage.setItem('ag-songs', JSON.stringify(toSave))
  }, [songs])

  /* ── addSong ────────────────────────────────────────────── */
  const addSong = useCallback((song) => {
    setSongs((prev) => [
      ...prev,
      { id: song.id, title: song.title, artist: song.artist, src: song.src },
    ])
  }, [])

  /* ── removeSong ─────────────────────────────────────────── */
  const removeSong = useCallback((id) => {
    setSongs((prev) => {
      const idx = prev.findIndex(s => s.id === id)
      if (idx === -1) return prev
      const newSongs = prev.filter(s => s.id !== id)
      
      // Moved setCurrentIdx outside of setSongs callback using a setTimeout to enqueue it after state is committed
      setTimeout(() => {
        setCurrentIdx(currentCur => {
          if (newSongs.length === 0) return 0
          if (idx < currentCur) return currentCur - 1
          if (idx === currentCur) return Math.min(currentCur, newSongs.length - 1)
          return currentCur
        })
      }, 0)
      
      return newSongs
    })
  }, [])

  /* ── moveSong (reorder) ─────────────────────────────────── */
  const moveSong = useCallback((fromIdx, toIdx) => {
    setSongs((prev) => {
      const next = [...prev]
      const [moved] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, moved)
      return next
    })
    /* Keep currentIdx pointing at the same song */
    setCurrentIdx((cur) => {
      if (cur === fromIdx) return toIdx
      if (fromIdx < cur && toIdx >= cur) return cur - 1
      if (fromIdx > cur && toIdx <= cur) return cur + 1
      return cur
    })
  }, [])

  return { songs, currentIdx, setCurrentIdx, addSong, removeSong, moveSong }
}
