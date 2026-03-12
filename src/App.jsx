import { useEffect, useCallback } from 'react'
import './globals.css'
import usePlaylist from './hooks/usePlaylist'
import useAudioPlayer from './hooks/useAudioPlayer'
import PlayerControls from './components/PlayerControls'
import Playlist from './components/Playlist'
import Visualizer from './components/Visualizer'
import ParticlesBackground from './components/ParticlesBackground'
import ErrorBoundary from './components/ErrorBoundary'

function AntigravityPlayer() {
  const playlist = usePlaylist()

  const player = useAudioPlayer({
    songs: playlist.songs,
    currentIdx: playlist.currentIdx,
    setCurrentIdx: playlist.setCurrentIdx,
  })

  // Define current song.
  const current = playlist.songs[playlist.currentIdx]

  // Destructure player so ESLint doesn't think `player` is a ref whose properties shouldn't be accessed.
  const {
    audioRef,
    duration,
    currentTime,
    isPlaying,
    loop,
    muted,
    volume,
    crossfade,
    crossfadeDuration,
    analyser,
    setCrossfade,
    setCrossfadeDuration,
    setVolume,
    toggleMute,
    toggleLoop,
    play,
    pause,
    seek,
    togglePlay,
    next,
    prev,
    shuffle,
    toggleShuffle,
    isLoading,
    isBuffering,
    loadError,
    setLoadError,
  } = player

  /* ── Keyboard shortcuts ─────────────────────────────────── */
  useEffect(() => {
    const handler = (e) => {
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      switch (e.key) {
        case ' ':
          e.preventDefault()
          togglePlay()
          break
        case 'ArrowLeft':
          prev()
          break
        case 'ArrowRight':
          next()
          break
        case 'm':
        case 'M':
          toggleMute()
          break
        case 's':
        case 'S':
          toggleShuffle()
          break
        case 'l':
        case 'L':
          toggleLoop()
          break
        default:
          break
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [togglePlay, prev, next, toggleMute, toggleShuffle, toggleLoop])

  return (
    <div className="app-layout">
      {/* ── Floating particles ─────────────────────────────── */}
      {/* <ParticlesBackground /> */}

      {/* ── Hidden audio element ──────────────────────────── */}
      <audio ref={audioRef} crossOrigin="anonymous" preload="metadata" />

      {/* ── Desktop Sidebar ───────────────────────────────── */}
      <aside className="app-sidebar">
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: '28px',
          fontWeight: 800,
          background: 'var(--energetic-gradient)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginBottom: '40px',
          letterSpacing: '-0.02em'
        }}>
          BeatNova
        </div>
      </aside>

      {/* ── Main Canvas (Visualizer & Art) ──────────────── */}
      <main className="app-main">
        <div style={{ 
          width: '100%', 
          maxWidth: '540px', 
          aspectRatio: '1/1', 
          background: 'var(--bg-card)', 
          borderRadius: '32px', 
          border: '1px solid var(--glass-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: 'var(--card-shadow)'
        }}>
          <div style={{ position: 'absolute', inset: 0, zIndex: 0, opacity: 0.8 }}>
            <Visualizer analyser={analyser} isPlaying={isPlaying} />
          </div>
          <div style={{
            width: '240px', 
            height: '240px', 
            borderRadius: '50%', 
            background: current?.coverArt 
              ? `url(${current.coverArt}) center/cover no-repeat` 
              : 'var(--primary)', 
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
            zIndex: 1,
            animation: 'spin 20s linear infinite',
            animationPlayState: isPlaying ? 'running' : 'paused',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
             <div style={{
               width: '80px',
               height: '80px',
               borderRadius: '50%',
               background: 'var(--bg-card)',
               border: '1px solid var(--glass-border)'
             }}></div>
          </div>
        </div>

        <div style={{ marginTop: '48px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '36px', fontFamily: 'var(--font-display)', fontWeight: 700, margin: 0, letterSpacing: '-0.02em', color: 'var(--text)' }}>
            {current?.title ?? 'No track selected'}
          </h1>
          <p style={{ fontSize: '18px', color: 'var(--muted)', marginTop: '8px', fontWeight: 500 }}>
            {current?.artist ?? '—'}
          </p>
        </div>
      </main>

      {/* ── Playlist Drawer ───────────────────────────────── */}
      <aside className="app-playlist">
        <Playlist
          songs={playlist.songs}
          currentIdx={playlist.currentIdx}
          isPlaying={isPlaying}
          onPlay={(idx) => {
            playlist.setCurrentIdx(idx)
            play()
          }}
          onRemove={playlist.removeSong}
          onAdd={playlist.addSong}
          onReorder={playlist.moveSong}
        />
      </aside>

      {/* ── Floating Player Controls ──────────────────────── */}
      <footer className="app-footer">
        <PlayerControls
          title={current?.title ?? 'No track'}
          artist={current?.artist ?? '—'}
          src={current?.src ?? ''}
          duration={duration}
          currentTime={currentTime}
          isPlaying={isPlaying}
          loop={loop}
          muted={muted}
          volume={volume}
          crossfade={crossfade}
          crossfadeDuration={crossfadeDuration}
          setCrossfade={setCrossfade}
          setCrossfadeDuration={setCrossfadeDuration}
          setVolume={setVolume}
          toggleMute={toggleMute}
          toggleLoop={toggleLoop}
          togglePlay={togglePlay}
          prev={prev}
          next={next}
          shuffle={shuffle}
          toggleShuffle={toggleShuffle}
          isLoading={isLoading}
          isBuffering={isBuffering}
          loadError={loadError}
          setLoadError={setLoadError}
          seek={seek}
        />
      </footer>
    </div>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <AntigravityPlayer />
    </ErrorBoundary>
  )
}

export default App
