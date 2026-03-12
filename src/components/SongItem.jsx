import { memo } from 'react'
import './SongItem.css'
/* ── EQ animation names mapped per bar ────────────────────── */
const EQ_ANIMS = [
  { anim: 'eq1', dur: '0.45s' },
  { anim: 'eq2', dur: '0.65s' },
  { anim: 'eq3', dur: '0.55s' },
  { anim: 'eq4', dur: '0.7s' },
  { anim: 'eq5', dur: '0.4s' },
]

/* ── Highlight matching substring ─────────────────────────── */
function Highlight({ text, query }) {
  if (!query) return text
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return text
  const before = text.slice(0, idx)
  const match = text.slice(idx, idx + query.length)
  const after = text.slice(idx + query.length)
  return (
    <>
      {before}
      <mark className="si__mark">{match}</mark>
      {after}
    </>
  )
}

/* ═══════════════════════════════════════════════════════════
   SongItem — BeatNova playlist row (draggable)
   ═══════════════════════════════════════════════════════════ */
const SongItem = function SongItem({
  song, index, isCurrent, isPlaying, onPlay, onRemove,
  query = '', dragProvided, isDragging,
}) {
  const showEq = isCurrent

  return (
    <div
      className={`si${isCurrent ? ' si--current' : ''}${isDragging ? ' si--dragging' : ''}`}
      role="listitem"
      tabIndex={0}
      onClick={() => onPlay(index)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onPlay(index)
        }
      }}
      ref={dragProvided?.innerRef}
      {...(dragProvided?.draggableProps || {})}
    >
      {/* ── Drag handle ──────────────────────────────────── */}
      <span
        className="si__drag"
        {...(dragProvided?.dragHandleProps || {})}
        title="Drag to reorder"
        aria-label="Drag to reorder"
      >
        ⠿
      </span>

      {/* ── Index circle ─────────────────────────────────── */}
      <div className={`si__idx${isCurrent ? ' si__idx--active' : ''}`}>
        {isCurrent && isPlaying ? '▶' : index + 1}
      </div>

      {/* ── Title + Artist column ────────────────────────── */}
      <div className="si__info">
        <div className={`si__title${isCurrent ? ' si__title--active' : ''}`}>
          <Highlight text={song.title} query={query} />
        </div>
        <div className="si__artist">
          <Highlight text={song.artist} query={query} />
        </div>
      </div>

      {/* ── EQ bars (render when current, pause when not playing) */}
      {showEq && (
        <div className="si__eq">
          {EQ_ANIMS.map((bar, i) => (
            <span
              key={i}
              className="si__eq-bar"
              style={{
                animation: `${bar.anim} ${bar.dur} ease-in-out infinite`,
                animationPlayState: isPlaying ? 'running' : 'paused',
                height: isPlaying ? undefined : '3px',
              }}
            />
          ))}
        </div>
      )}

      {/* ── Remove button ────────────────────────────────── */}
      <button
        className="si__remove"
        onClick={(e) => {
          e.stopPropagation()
          onRemove(song.id)
        }}
        title="Remove song"
        aria-label="Remove song"
      >
        ✕
      </button>
    </div>
  )
}

export default memo(SongItem, (prev, next) =>
  prev.isCurrent === next.isCurrent &&
  prev.isPlaying === next.isPlaying &&
  prev.song.id === next.song.id &&
  prev.index === next.index &&
  prev.isDragging === next.isDragging &&
  prev.query === next.query
)
