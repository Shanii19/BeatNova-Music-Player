import { memo } from 'react'
import SeekBar from './SeekBar'
import './PlayerControls.css'

/* ═══════════════════════════════════════════════════════════
   PlayerControls — BeatNova transport + volume UI
   ═══════════════════════════════════════════════════════════ */
export default memo(function PlayerControls({
  title = 'No track',
  artist = '—',
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  loop,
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
  src,
  isLoading = false,
  isBuffering = false,
  loadError = null,
  setLoadError,
}) {
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  /* Speaker icon based on volume / mute state */
  const speakerIcon = muted || volume === 0 ? '🔇' : volume < 0.5 ? '🔈' : '🔊'

  /* Play button content */
  let playContent
  if (isLoading) {
    playContent = <span className="pc__spinner" />
  } else if (isBuffering) {
    playContent = <span className="pc__buffer-icon">⟳</span>
  } else {
    playContent = <span className="pc__play-icon">{isPlaying ? '⏸' : '▶'}</span>
  }

  return (
    <div className="pc">
      {/* ── Left: Now Playing ────────────────────────────── */}
      <div className="pc__left">
        <div className="pc__now">
          <div className="pc__title">{title}</div>
          <div className="pc__artist">{artist}</div>

          {/* Error pill */}
          {loadError && (
            <div className="pc__error-pill">
              <span>⚠ {loadError}</span>
              <button
                className="pc__error-dismiss"
                onClick={() => setLoadError?.(null)}
                aria-label="Dismiss error"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Screen reader live region for announcements */}
      <div
        aria-live="polite"
        aria-atomic="true"
        style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}
      >
        {isPlaying ? `Now playing: ${title} by ${artist}` : 'Paused'}
      </div>

      {/* ── Center: Transport & Seekbar ──────────────────── */}
      <div className="pc__center">
        <div className="pc__controls">
          <button
            className={`pc__btn pc__btn--sm${shuffle ? ' pc__btn--active' : ''}`}
            onClick={toggleShuffle}
            title="Shuffle"
            aria-label="Toggle shuffle"
            aria-pressed={shuffle}
          >
            ⇄
          </button>

          <button className="pc__btn pc__btn--sm" onClick={prev} title="Previous" aria-label="Previous track">
            ⏮
          </button>

          {/* Play / Pause — hero button */}
          <button
            className={`pc__btn pc__btn--play${isPlaying ? ' pc__btn--playing' : ''}${isLoading ? ' pc__btn--loading' : ''}`}
            onClick={togglePlay}
            disabled={isLoading}
            title={isLoading ? 'Loading…' : isPlaying ? 'Pause' : 'Play'}
            aria-label={isLoading ? 'Loading' : isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying && !isLoading && !isBuffering && <span className="pc__ripple" />}
            {playContent}
          </button>

          <button className="pc__btn pc__btn--sm" onClick={next} title="Next" aria-label="Next track">
            ⏭
          </button>

          <button
            className={`pc__btn pc__btn--sm${loop ? ' pc__btn--active' : ''}`}
            onClick={toggleLoop}
            title="Loop"
            aria-label="Toggle loop"
            aria-pressed={loop}
          >
            ↻
          </button>
        </div>

        <SeekBar
          progress={progress}
          duration={duration}
          currentTime={currentTime}
          onSeek={seek}
          audioUrl={src}
          isLoading={isLoading}
        />
      </div>

      {/* ── Right: Extras (Volume, Crossfade) ────────────── */}
      <div className="pc__right">
        <div className="pc__volume">
          <button
            className={`pc__vol-btn${muted ? ' pc__vol-btn--muted' : ''}`}
            onClick={toggleMute}
            title={muted ? 'Unmute' : 'Mute'}
            aria-label="Toggle mute"
            aria-pressed={muted}
          >
            {speakerIcon}
          </button>
          <input
            className="pc__vol-slider"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={muted ? 0 : volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            title="Volume"
            aria-label="Volume control"
            aria-valuetext={`${Math.round(volume * 100)}%`}
          />
        </div>

        <div className="pc__crossfade">
          <label className="pc__xfade-label" title="Crossfade active">
            X-FADE
          </label>
          <input
            type="checkbox"
            checked={crossfade}
            onChange={(e) => setCrossfade(e.target.checked)}
            title="Enable Crossfade"
            aria-label="Enable Crossfade"
          />
          <input
            type="range"
            min="1"
            max="10"
            step="1"
            value={crossfadeDuration}
            onChange={(e) => setCrossfadeDuration(parseInt(e.target.value, 10))}
            disabled={!crossfade}
            title="Crossfade Duration (seconds)"
            aria-label="Crossfade Duration"
            style={{ width: '60px' }}
          />
        </div>
      </div>
    </div>
  )
})
