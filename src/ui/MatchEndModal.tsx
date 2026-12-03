import React from 'react';
import { GameState } from '../data/types';

interface MatchEndModalProps {
  state: GameState;
  onPlayAgain: () => void;
}

export const MatchEndModal: React.FC<MatchEndModalProps> = ({ state, onPlayAgain }) => {
  if (state.phase !== 'VICTORY' && state.phase !== 'DEFEAT') return null;
  const isVictory = state.phase === 'VICTORY';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(5, 8, 20, 0.8)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
      }}
    >
      <div
        className="hud-panel"
        style={{
          padding: '28px 36px',
          textAlign: 'center',
          maxWidth: 420,
          border: `2px solid ${isVictory ? '#fbbf24' : '#ef4444'}`,
        }}
      >
        <div style={{ fontSize: 44 }}>{isVictory ? '🏆' : '💀'}</div>
        <h2
          style={{
            margin: '8px 0 6px',
            fontSize: 28,
            color: isVictory ? '#fde047' : '#f87171',
          }}
        >
          {isVictory ? 'Pantheon Triumphant!' : 'Pantheon Fallen'}
        </h2>
        <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 18px' }}>
          {isVictory
            ? `You conquered all ${state.maxRounds} trials of the Celestial Convergence with ${state.playerHp} HP remaining!`
            : `Your forces fell on Round ${state.round} of ${state.maxRounds}. Rearrange your synergies and try again!`}
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 16,
            marginBottom: 20,
            fontSize: 12,
            color: '#94a3b8',
          }}
        >
          <div>Level {state.level}</div>
          <div>·</div>
          <div>{state.activeTraits.filter((t) => t.activeTier > 0).length} Active Traits</div>
          <div>·</div>
          <div>{state.augments.length} Augments</div>
        </div>

        <button
          className="hud-btn hud-btn-gold"
          style={{ padding: '10px 24px', fontSize: 14 }}
          onClick={onPlayAgain}
        >
          Play Again
        </button>
      </div>
    </div>
  );
};
