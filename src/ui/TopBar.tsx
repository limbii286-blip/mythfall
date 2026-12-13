import React from 'react';
import { calculateInterest } from '../data/economy';
import { ROUNDS } from '../data/rounds';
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
  onToggleRecipes: () => void;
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
  onToggleRecipes,
  onToggleHelp,
  onRestart,
}) => {
  const interest = calculateInterest(state.gold);
  const hpPct = Math.max(0, Math.min(100, (state.playerHp / state.maxPlayerHp) * 100));

  return (
    <div
      style={{
        position: 'absolute',
        top: 8,
        left: 10,
        right: 10,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        pointerEvents: 'none',
        zIndex: 20,
      }}
    >
      {/* Left: Title, HP, Streak */}
      <div
        className="hud-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '6px 11px',
          pointerEvents: 'auto',
          flexShrink: 0,
        }}
      >
        <div style={{ fontWeight: 900, letterSpacing: '0.08em', color: '#fbbf24', fontSize: 13 }}>
          MYTHFALL
        </div>
        <div style={{ height: 18, width: 1, background: 'rgba(255,255,255,0.14)' }} />

        {/* Player HP */}
        <div style={{ minWidth: 88 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 2 }}>
            <span style={{ color: '#cbd5e1', fontWeight: 600 }}>HP</span>
            <span style={{ color: hpPct > 35 ? '#4ade80' : '#f87171', fontWeight: 800 }}>
              {state.playerHp}
            </span>
          </div>
          <div style={{ height: 5, background: '#1e293b', borderRadius: 4, overflow: 'hidden' }}>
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

        {/* Streak */}
        {(state.winStreak >= 2 || state.lossStreak >= 2) && (
          <div
            title={
              state.winStreak >= 2
                ? `Win Streak: ${state.winStreak} (bonus gold per round)`
                : `Loss Streak: ${state.lossStreak} (comeback bonus gold per round)`
            }
            style={{
              fontSize: 11,
              fontWeight: 800,
              padding: '2px 7px',
              borderRadius: 6,
              background:
                state.winStreak >= 2 ? 'rgba(249, 115, 22, 0.2)' : 'rgba(56, 189, 248, 0.2)',
              border: `1px solid ${state.winStreak >= 2 ? '#f97316' : '#38bdf8'}`,
              color: state.winStreak >= 2 ? '#fdba74' : '#7dd3fc',
            }}
          >
            {state.winStreak >= 2 ? `🔥 ${state.winStreak}` : `💧 ${state.lossStreak}`}
          </div>
        )}

        <div
          title={`Gold: ${state.gold}g (+${interest}g interest next round)`}
          style={{
            fontSize: 12,
            fontWeight: 800,
            color: '#fde047',
            background: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(251, 191, 36, 0.35)',
            borderRadius: 6,
            padding: '2px 7px',
          }}
        >
          🪙 {state.gold}g
        </div>
      </div>

      {/* Center: Stage Timeline + Phase Control */}
      <div
        className="hud-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '5px 12px',
          pointerEvents: 'auto',
          minWidth: 0,
        }}
      >
        {/* 8-Round Stage Timeline */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }} title={roundDef.subtitle}>
          {ROUNDS.map((r) => {
            const hist = state.roundHistory[r.roundNumber - 1];
            const isCurrent = state.round === r.roundNumber;
            const icon = r.roundNumber === 8 ? '👑' : r.hasAugment ? '✨' : r.hasArmory ? '🎁' : '⚔️';
            const bg =
              hist === 'win'
                ? 'rgba(34, 197, 94, 0.3)'
                : hist === 'loss'
                ? 'rgba(239, 68, 68, 0.3)'
                : isCurrent
                ? 'rgba(245, 158, 11, 0.35)'
                : 'rgba(30, 41, 59, 0.65)';
            const border = isCurrent
              ? '#fde047'
              : hist === 'win'
              ? '#22c55e'
              : hist === 'loss'
              ? '#ef4444'
              : 'rgba(148, 163, 184, 0.25)';

            return (
              <div
                key={r.roundNumber}
                title={`Round ${r.roundNumber}: ${r.name}`}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  background: bg,
                  border: `1.5px solid ${border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                {icon}
              </div>
            );
          })}
          {state.round > ROUNDS.length && (
            <span style={{ fontSize: 11, fontWeight: 800, color: '#c084fc', marginLeft: 4 }}>
              R{state.round}
            </span>
          )}
        </div>

        <div style={{ height: 18, width: 1, background: 'rgba(255,255,255,0.14)' }} />

        {state.phase === 'PREP' && (
          <>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#7dd3fc', whiteSpace: 'nowrap' }}>
              PREP {Math.ceil(state.prepTimeLeft)}s
            </span>
            <button
              className="hud-btn hud-btn-gold"
              style={{ padding: '4px 10px', fontSize: 11, whiteSpace: 'nowrap' }}
              onClick={onStartCombat}
              title="Start Combat (Space)"
            >
              ⚔️ Fight [Space]
            </button>
          </>
        )}

        {state.phase === 'COMBAT' && (
          <>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#fb7185', whiteSpace: 'nowrap' }}>
              ⚔️ COMBAT
            </span>
            <button
              className="hud-btn"
              style={{ padding: '4px 8px', fontSize: 11 }}
              onClick={onToggleSpeed}
              title="Toggle Combat Speed (1 / 2)"
            >
              {state.combatSpeed}×
            </button>
          </>
        )}

        {state.phase === 'ROUND_END' && (
          <span style={{ fontSize: 11, fontWeight: 800, color: '#fde047', whiteSpace: 'nowrap' }}>
            {state.lastRoundResult?.winner === 'player' ? '🏆 VICTORY' : '💀 DEFEAT'}
          </span>
        )}

        {(state.phase === 'AUGMENT' || state.phase === 'ARMORY') && (
          <span style={{ fontSize: 11, fontWeight: 700, color: '#c084fc', whiteSpace: 'nowrap' }}>
            {state.phase === 'AUGMENT' ? '✨ AUGMENT' : '🎁 ARMORY'}
          </span>
        )}
      </div>

      {/* Right: Team Cap & Compact Utility Controls */}
      <div
        className="hud-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 10px',
          pointerEvents: 'auto',
          flexShrink: 0,
        }}
      >
        <div
          title="Deployed units / Max team size"
          style={{
            padding: '3px 8px',
            borderRadius: 6,
            background:
              deployedCount >= teamLimit ? 'rgba(56, 189, 248, 0.16)' : 'rgba(245, 158, 11, 0.18)',
            border: '1px solid rgba(148, 163, 184, 0.35)',
            fontSize: 11,
            fontWeight: 700,
            whiteSpace: 'nowrap',
          }}
        >
          {deployedCount}/{teamLimit} Units
        </div>
        <button
          className="hud-btn"
          style={{ padding: '4px 7px', fontSize: 11 }}
          onClick={onToggleRecipes}
          title="Relic Forge Recipes"
        >
          ⚒️
        </button>
        <button
          className="hud-btn"
          style={{ padding: '4px 7px', fontSize: 11 }}
          onClick={onToggleMute}
          title={muted ? 'Unmute SFX' : 'Mute SFX'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
        <button
          className="hud-btn"
          style={{ padding: '4px 7px', fontSize: 11 }}
          onClick={onToggleHelp}
          title="How to Play & Hotkeys"
        >
          ❓
        </button>
        <button
          className="hud-btn"
          style={{ padding: '4px 8px', fontSize: 11 }}
          onClick={onRestart}
        >
          ↺
        </button>
      </div>
    </div>
  );
};
