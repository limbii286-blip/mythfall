import React from 'react';
import { calculateInterest } from '../data/economy';
import { GameState, RoundDef } from '../data/types';

interface TopBarProps {
  state: GameState;
  roundDef: RoundDef;
  deployedCount: number;
  teamLimit: number;
  muted: boolean;
  onStartCombat: () => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onToggleHelp: () => void;
  onRestart: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  roundDef,
  deployedCount,
  teamLimit,
  muted,
  onStartCombat,
  onToggleSpeed,
  onToggleMute,
  onToggleHelp,
  onRestart,
}) => {
  const interest = calculateInterest(state.gold);
  const hpPct = Math.max(0, Math.min(100, (state.playerHp / state.maxPlayerHp) * 100));

  return (
    <div
      style={{
        position: 'absolute',
        top: 10,
        left: 12,
        right: 12,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        pointerEvents: 'none',
        zIndex: 20,
      }}
    >
      {/* Left: Title, Round, HP, Gold */}
      <div
        className="hud-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '8px 14px',
          pointerEvents: 'auto',
        }}
      >
        <div style={{ fontWeight: 800, letterSpacing: '0.08em', color: '#fbbf24', fontSize: 15 }}>
          MYTHFALL
        </div>
        <div style={{ height: 22, width: 1, background: 'rgba(255,255,255,0.14)' }} />
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#e2e8f0' }}>
            Round {state.round} / {state.maxRounds} — {roundDef.name}
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>{roundDef.subtitle}</div>
        </div>
        <div style={{ height: 22, width: 1, background: 'rgba(255,255,255,0.14)' }} />

        {/* Player HP */}
        <div style={{ minWidth: 112 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
            <span style={{ color: '#cbd5e1', fontWeight: 600 }}>HP</span>
            <span style={{ color: hpPct > 35 ? '#4ade80' : '#f87171', fontWeight: 700 }}>
              {state.playerHp}/{state.maxPlayerHp}
            </span>
          </div>
          <div style={{ height: 6, background: '#1e293b', borderRadius: 4, overflow: 'hidden' }}>
            <div
              style={{
                width: `${hpPct}%`,
                height: '100%',
                background: hpPct > 35 ? '#22c55e' : '#ef4444',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
        </div>

        {/* Gold */}
        <div
          title={`Gold: ${state.gold} (+${interest} interest next round, max +5)`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(251, 191, 36, 0.35)',
            borderRadius: 8,
            padding: '4px 10px',
          }}
        >
          <span style={{ fontSize: 14 }}>🪙</span>
          <span style={{ fontWeight: 800, color: '#fde047', fontSize: 14 }}>{state.gold}g</span>
          <span style={{ fontSize: 11, color: '#cbd5e1' }}>(+{interest})</span>
        </div>
      </div>

      {/* Center: Phase & Combat Controls */}
      <div
        className="hud-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '7px 14px',
          pointerEvents: 'auto',
        }}
      >
        {state.phase === 'PREP' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#38bdf8',
                  display: 'inline-block',
                }}
              />
              <span style={{ fontSize: 12, fontWeight: 700, color: '#7dd3fc' }}>
                PREPARATION ({Math.ceil(state.prepTimeLeft)}s)
              </span>
            </div>
            <button
              className="hud-btn hud-btn-gold"
              style={{ padding: '6px 12px', fontSize: 12 }}
              onClick={onStartCombat}
            >
              ⚔️ Start Combat
            </button>
          </>
        )}

        {state.phase === 'COMBAT' && (
          <>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#fb7185' }}>
              ⚔️ COMBAT IN PROGRESS — BOARD LOCKED
            </span>
            <button
              className="hud-btn"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={onToggleSpeed}
            >
              {state.combatSpeed}× Speed
            </button>
          </>
        )}

        {state.phase === 'ROUND_END' && (
          <span style={{ fontSize: 12, fontWeight: 700, color: '#fde047' }}>
            {state.lastRoundResult?.winner === 'player' ? '🏆 ROUND VICTORY!' : '💀 ROUND DEFEAT'}
          </span>
        )}

        {state.phase === 'AUGMENT' && (
          <span style={{ fontSize: 12, fontWeight: 700, color: '#c084fc' }}>
            ✨ CHOOSE AN AUGMENT
          </span>
        )}
      </div>

      {/* Right: Team Cap, Audio, Help, Restart */}
      <div
        className="hud-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '7px 12px',
          pointerEvents: 'auto',
        }}
      >
        <div
          title="Deployed units on board / Maximum team size"
          style={{
            padding: '4px 10px',
            borderRadius: 7,
            background:
              deployedCount >= teamLimit ? 'rgba(56, 189, 248, 0.16)' : 'rgba(245, 158, 11, 0.18)',
            border: '1px solid rgba(148, 163, 184, 0.35)',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          Team: {deployedCount} / {teamLimit}
        </div>
        <button
          className="hud-btn"
          style={{ padding: '5px 9px', fontSize: 12 }}
          onClick={onToggleMute}
          title={muted ? 'Unmute SFX' : 'Mute SFX'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
        <button
          className="hud-btn"
          style={{ padding: '5px 9px', fontSize: 12 }}
          onClick={onToggleHelp}
          title="How to Play"
        >
          ❓
        </button>
        <button
          className="hud-btn"
          style={{ padding: '5px 10px', fontSize: 12 }}
          onClick={onRestart}
        >
          Restart
        </button>
      </div>
    </div>
  );
};
