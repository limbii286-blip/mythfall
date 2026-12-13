import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const msg = error instanceof Error ? error.message : String(error);
    return { hasError: true, message: msg || 'Unexpected error initializing Mythfall.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            width: '100vw',
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#090b16',
            color: '#f8fafc',
            padding: 24,
          }}
        >
          <div
            className="hud-panel"
            style={{ maxWidth: 460, padding: 28, textAlign: 'center', borderColor: '#ef4444' }}
          >
            <div style={{ fontSize: 40, marginBottom: 10 }}>⚠️</div>
            <h2 style={{ margin: '0 0 8px', color: '#fbbf24' }}>Unable to Launch Mythfall</h2>
            <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 16px' }}>
              {this.state.message}
            </p>
            <button
              className="hud-btn hud-btn-gold"
              style={{ padding: '9px 20px', fontSize: 13 }}
              onClick={() => window.location.reload()}
            >
              Retry Launch
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
