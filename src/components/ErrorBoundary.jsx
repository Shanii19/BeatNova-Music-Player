import { Component } from 'react'

/* ═══════════════════════════════════════════════════════════
   ErrorBoundary — catches render/lifecycle errors
   ═══════════════════════════════════════════════════════════ */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={styles.container}>
          <div style={styles.card}>
            <span style={styles.icon}>⚠</span>

            <h1 style={styles.heading}>SYSTEM MALFUNCTION</h1>

            <p style={styles.message}>
              {this.state.error?.message || 'An unexpected error occurred.'}
            </p>

            <button
              style={styles.btnPrimary}
              onClick={() => window.location.reload()}
              onMouseOver={e => { e.currentTarget.style.opacity = '0.85' }}
              onMouseOut={e => { e.currentTarget.style.opacity = '1' }}
            >
              REBOOT PLAYER
            </button>

            <button
              style={styles.btnSecondary}
              onClick={() => { localStorage.clear(); window.location.reload() }}
              onMouseOver={e => { e.currentTarget.style.opacity = '0.7' }}
              onMouseOut={e => { e.currentTarget.style.opacity = '1' }}
            >
              CLEAR DATA &amp; REBOOT
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

/* ── Inline styles (no CSS file needed) ──────────────────── */
const styles = {
  container: {
    position: 'fixed',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#03050f',
    zIndex: 99999,
    fontFamily: "'Be Vietnam Pro', sans-serif",
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
    padding: '48px 40px',
    maxWidth: '460px',
    textAlign: 'center',
  },
  icon: {
    fontSize: '64px',
    color: '#f59e0b',
    marginBottom: '8px',
    filter: 'drop-shadow(0 0 20px rgba(245, 158, 11, 0.5))',
  },
  heading: {
    fontFamily: "'Orbitron', sans-serif",
    fontSize: '1.75rem',
    fontWeight: 700,
    letterSpacing: '3px',
    background: 'linear-gradient(135deg, #00e5ff, #7c3aed)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    margin: 0,
  },
  message: {
    fontFamily: "'Space Mono', monospace",
    fontSize: '0.85rem',
    color: 'rgba(255,255,255,0.45)',
    maxWidth: '400px',
    lineHeight: 1.6,
    wordBreak: 'break-word',
    margin: '4px 0 12px',
  },
  btnPrimary: {
    fontFamily: "'Orbitron', sans-serif",
    fontSize: '0.8rem',
    fontWeight: 600,
    letterSpacing: '2px',
    padding: '14px 36px',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    color: '#fff',
    background: 'linear-gradient(135deg, #00e5ff, #7c3aed)',
    boxShadow: '0 0 24px rgba(0, 229, 255, 0.3)',
    transition: 'opacity 0.2s',
  },
  btnSecondary: {
    fontFamily: "'Space Mono', monospace",
    fontSize: '0.7rem',
    padding: '10px 24px',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '8px',
    cursor: 'pointer',
    color: 'rgba(255,255,255,0.5)',
    background: 'transparent',
    transition: 'opacity 0.2s',
  },
}
