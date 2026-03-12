import { useState, useRef, useCallback, useMemo, memo } from 'react'
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd'
import SongItem from './SongItem'
import { uid } from '../hooks/usePlaylist'
import jsmediatags from 'jsmediatags/dist/jsmediatags.min.js'
import './Playlist.css'

/* ═══════════════════════════════════════════════════════════
   Playlist — BeatNova tabbed playlist & add-song panel
   ═══════════════════════════════════════════════════════════ */
export default memo(function Playlist({ songs, currentIdx, isPlaying, onPlay, onRemove, onAdd, onReorder }) {
  const [mainTab, setMainTab] = useState('playlist') // 'playlist' | 'add'
  const [addTab, setAddTab] = useState('file')        // 'file' | 'url'
  const [search, setSearch] = useState('')
  const [dragOver, setDragOver] = useState(false)

  /* URL form state */
  const [url, setUrl] = useState('')
  const [urlTitle, setUrlTitle] = useState('')
  const [urlArtist, setUrlArtist] = useState('')
  const [urlError, setUrlError] = useState('')
  const [urlWarning, setUrlWarning] = useState('')
  const [urlChecking, setUrlChecking] = useState(false)

  const fileRef = useRef(null)

  /* ── Filtered songs ─────────────────────────────────────── */
  const filtered = useMemo(() => {
    if (!search.trim()) return songs
    const q = search.toLowerCase()
    return songs.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q)
    )
  }, [songs, search])

  const queryActive = search.trim().length > 0

  /* ── Drag end handler ───────────────────────────────────── */
  const handleDragEnd = useCallback(
    ({ source, destination }) => {
      if (!destination || source.index === destination.index) return
      onReorder(source.index, destination.index)
    },
    [onReorder]
  )

  const parseFileMetadata = (file) => {
    return new Promise((resolve) => {
      jsmediatags.read(file, {
        onSuccess: (tag) => {
          let coverArt = null
          if (tag.tags.picture) {
            const { data, format } = tag.tags.picture
            // jsmediatags returns array of bytes, let's convert to Blob
            const byteArray = new Uint8Array(data)
            const blob = new Blob([byteArray], { type: format })
            coverArt = URL.createObjectURL(blob)
          }
          resolve({
            title: tag.tags.title || file.name.replace(/\.[^/.]+$/, ''),
            artist: tag.tags.artist || 'Local File',
            coverArt,
          })
        },
        onError: () => {
          resolve({
            title: file.name.replace(/\.[^/.]+$/, ''),
            artist: 'Local File',
            coverArt: null,
          })
        }
      })
    })
  }

  /* ── Handle file(s) ─────────────────────────────────────── */
  const handleFiles = useCallback(
    (files) => {
      Array.from(files).forEach(async (file) => {
        if (!file.type.startsWith('audio/')) return
        const meta = await parseFileMetadata(file)
        onAdd({
          id: uid(),
          title: meta.title,
          artist: meta.artist,
          src: URL.createObjectURL(file),
          coverArt: meta.coverArt,
        })
      })
    },
    [onAdd]
  )

  /* ── Drop zone handlers ─────────────────────────────────── */
  const onDragOver = (e) => { e.preventDefault(); setDragOver(true) }
  const onDragLeave = () => setDragOver(false)
  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    handleFiles(e.dataTransfer.files)
  }

  /* ── URL validation ─────────────────────────────────────── */
  const AUDIO_EXT = /\.(mp3|wav|ogg|flac|aac|m4a|opus|webm)(\?.*)?$/i
  const KNOWN_STREAM = /(soundhelix\.com|samplelib\.com|freesound\.org)/i

  const validateUrl = (rawUrl) => {
    const trimmed = rawUrl.trim()
    if (!trimmed) return 'Please enter a URL'
    if (!/^https?:\/\//i.test(trimmed)) return 'URL must start with http:// or https://'
    if (!AUDIO_EXT.test(trimmed) && !KNOWN_STREAM.test(trimmed)) {
      return 'Please enter a valid audio URL (.mp3, .wav, .ogg, etc.)'
    }
    return ''
  }

  /* ── URL submit ─────────────────────────────────────────── */
  const handleUrlSubmit = async () => {
    const trimmed = url.trim()
    setUrlWarning('')
    const error = validateUrl(trimmed)
    if (error) { setUrlError(error); return }
    setUrlError('')
    setUrlChecking(true)

    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 5000)
      await fetch(trimmed, { method: 'HEAD', mode: 'no-cors', signal: controller.signal })
      clearTimeout(timeout)
    } catch {
      setUrlWarning('URL may not be reachable. Added anyway.')
    }

    onAdd({
      id: uid(),
      title: urlTitle.trim() || 'Untitled',
      artist: urlArtist.trim() || 'Unknown Artist',
      src: trimmed,
    })
    setUrlChecking(false)
    setUrl('')
    setUrlTitle('')
    setUrlArtist('')
  }

  return (
    <div className="pl">
      {/* ════ Main tabs ═══════════════════════════════════ */}
      <div className="pl__tabs">
        <button
          className={`pl__tab${mainTab === 'playlist' ? ' pl__tab--active' : ''}`}
          onClick={() => setMainTab('playlist')}
        >
          PLAYLIST ({songs.length})
        </button>
        <button
          className={`pl__tab${mainTab === 'add' ? ' pl__tab--active' : ''}`}
          onClick={() => setMainTab('add')}
        >
          + ADD SONG
        </button>
      </div>

      {/* ════ PLAYLIST tab ════════════════════════════════ */}
      {mainTab === 'playlist' && (
        <div className="pl__content">
          {/* ── Case 1: No songs at all ──────────────────── */}
          {songs.length === 0 ? (
            <div className="pl__empty-state">
              <div className="pl__empty-stars">
                <span className="pl__star" style={{ animationDelay: '0s' }} />
                <span className="pl__star" style={{ animationDelay: '0.6s' }} />
                <span className="pl__star" style={{ animationDelay: '1.2s' }} />
              </div>
              <div className="pl__empty-icon">🎵</div>
              <h3 className="pl__empty-heading">NO TRANSMISSIONS</h3>
              <p className="pl__empty-sub">Add your first track to begin the journey</p>
              <div className="pl__empty-ctas">
                <button
                  className="pl__empty-btn pl__empty-btn--cyan"
                  onClick={() => { setMainTab('add'); setAddTab('file') }}
                >
                  ⬆ UPLOAD FILE
                </button>
                <button
                  className="pl__empty-btn pl__empty-btn--violet"
                  onClick={() => { setMainTab('add'); setAddTab('url') }}
                >
                  🔗 ADD URL
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Search */}
              <div className="pl__search-wrap">
                <span className="pl__search-icon">🔍</span>
                <input
                  className="pl__search"
                  type="text"
                  placeholder="Search songs…"
                  value={search}
                  aria-label="Search songs"
                  aria-controls="playlist-list"
                  onChange={(e) => setSearch(e.target.value)}
                />
                {queryActive && (
                  <button
                    className="pl__search-clear"
                    onClick={() => setSearch('')}
                    title="Clear search"
                    aria-label="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Results count */}
              {queryActive && filtered.length > 0 && (
                <div className="pl__results-count">
                  Showing {filtered.length} of {songs.length} songs
                </div>
              )}

              {/* Song list */}
              <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="playlist">
                  {(provided) => (
                    <div
                      id="playlist-list"
                      role="list"
                      className="pl__list"
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                    >
                      {filtered.length > 0 ? (
                        filtered.map((song, filterIdx) => {
                          const realIdx = songs.findIndex((s) => s.id === song.id)
                          return (
                            <Draggable
                              key={song.id}
                              draggableId={song.id}
                              index={queryActive ? realIdx : filterIdx}
                              isDragDisabled={queryActive}
                            >
                              {(dragProvided, snapshot) => (
                                <SongItem
                                  song={song}
                                  index={realIdx}
                                  isCurrent={realIdx === currentIdx}
                                  isPlaying={isPlaying}
                                  onPlay={onPlay}
                                  onRemove={onRemove}
                                  query={queryActive ? search.trim() : ''}
                                  dragProvided={dragProvided}
                                  isDragging={snapshot.isDragging}
                                />
                              )}
                            </Draggable>
                          )
                        })
                      ) : (
                        /* ── Case 2: Search returned zero results ── */
                        <div className="pl__empty-state pl__empty-state--compact">
                          <div className="pl__empty-icon">🔭</div>
                          <h3 className="pl__empty-heading">SIGNAL NOT FOUND</h3>
                          <p className="pl__empty-sub">
                            No tracks matching &ldquo;{search.trim()}&rdquo;
                          </p>
                          <button
                            className="pl__empty-btn pl__empty-btn--cyan"
                            onClick={() => setSearch('')}
                          >
                            CLEAR SEARCH
                          </button>
                        </div>
                      )}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>
            </>
          )}
        </div>
      )}

      {/* ════ ADD SONG tab ════════════════════════════════ */}
      {mainTab === 'add' && (
        <div className="pl__content">
          {/* Sub-tabs */}
          <div className="pl__subtabs">
            <button
              className={`pl__subtab${addTab === 'file' ? ' pl__subtab--active' : ''}`}
              onClick={() => setAddTab('file')}
            >
              FILE UPLOAD
            </button>
            <button
              className={`pl__subtab${addTab === 'url' ? ' pl__subtab--active' : ''}`}
              onClick={() => setAddTab('url')}
            >
              URL / STREAM
            </button>
          </div>

          {/* ── FILE UPLOAD ──────────────────────────────── */}
          {addTab === 'file' && (
            <div
              className={`pl__drop${dragOver ? ' pl__drop--over' : ''}`}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
            >
              <input
                ref={fileRef}
                type="file"
                multiple
                accept="audio/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  handleFiles(e.target.files)
                  e.target.value = ''
                }}
              />
              <div className="pl__drop-icon">🎵</div>
              <div className="pl__drop-text">
                Drag &amp; drop audio files here
              </div>
              <div className="pl__drop-hint">or click to browse</div>
            </div>
          )}

          {/* ── URL / STREAM ─────────────────────────────── */}
          {addTab === 'url' && (
            <div className="pl__url-form">
              <div className="pl__input-wrap">
                <input
                  className={`pl__input${urlError ? ' pl__input--error' : ''}`}
                  type="url"
                  placeholder="MP3 URL or stream link…"
                  value={url}
                  onChange={(e) => { setUrl(e.target.value); setUrlError(''); setUrlWarning('') }}
                  onPaste={(e) => {
                    e.preventDefault()
                    const pasted = (e.clipboardData || window.clipboardData).getData('text').trim()
                    setUrl(pasted)
                    setUrlError('')
                    setUrlWarning('')
                  }}
                />
                {url && (
                  <button
                    className="pl__input-clear"
                    onClick={() => { setUrl(''); setUrlError(''); setUrlWarning('') }}
                    aria-label="Clear URL"
                  >
                    ✕
                  </button>
                )}
              </div>

              {urlError && <div className="pl__url-error">{urlError}</div>}
              {urlWarning && <div className="pl__url-warning">{urlWarning}</div>}

              <input
                className="pl__input"
                type="text"
                placeholder="Track Title"
                value={urlTitle}
                onChange={(e) => setUrlTitle(e.target.value)}
              />
              <input
                className="pl__input"
                type="text"
                placeholder="Artist Name"
                value={urlArtist}
                onChange={(e) => setUrlArtist(e.target.value)}
              />
              <button
                className={`pl__add-btn${urlChecking ? ' pl__add-btn--checking' : ''}`}
                onClick={handleUrlSubmit}
                disabled={urlChecking}
              >
                {urlChecking ? (
                  <><span className="pl__add-spinner" /> CHECKING…</>
                ) : (
                  'ADD TO PLAYLIST ⬆'
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
})
