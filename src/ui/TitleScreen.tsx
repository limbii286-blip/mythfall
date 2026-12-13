import React from 'react';
import { BANNER_ART_URL } from '../assets/mythicArt';
import { GameMode } from '../data/types';

interface TitleScreenProps {
  onStart: (mode: GameMode) => void;
  onOpenHelp: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, onOpenHelp }) => {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(6, 8, 18, 0.88)',
        backgroundImage: BANNER_ART_URL,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backdropFilter: 'blur(4px)',
        padding: 24,
      }}
    >
      <div
        className="hud-panel"
        style={{
          maxWidth: 580,
          width: '100%',
          padding: '34px 36px',
          textAlign: 'center',
          background: 'rgba(10, 14, 32, 0.86)',
          border: '1.5px solid rgba(251, 191, 36, 0.55)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.78)',
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.24em',
            color: '#7dd3fc',
            textTransform: 'uppercase',
            marginBottom: 8,
          }}
        >
          3D Mythic Auto-Battler
        </div>
        <h1
          style={{
            margin: '0 0 10px',
            fontSize: 44,
            fontWeight: 900,
            letterSpacing: '0.1em',
            color: '#fde047',
            textShadow: '0 4px 24px rgba(245, 158, 11, 0.4)',
          }}
        >
          MYTHFALL
        </h1>
        <p style={{ margin: '0 0 24px', fontSize: 13.5, color: '#cbd5e1', lineHeight: 1.6 }}>
          Summon gods, monsters, and spirits from Greek, Norse, Egyptian, and Japanese mythologies.
          Forge Legendary Relics, unlock Pantheon synergies, and command the Celestial Sanctum.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 320, margin: '0 auto' }}>
          <button
            className="hud-btn hud-btn-gold"
            style={{ padding: '12px 20px', fontSize: 15, fontWeight: 800 }}
            onClick={() => onStart('standard')}
          >
            ⚔️ Play 8-Round Trial
          </button>
          <button
            className="hud-btn"
            style={{ padding: '10px 18px', fontSize: 13 }}
            onClick={() => onStart('endless')}
          >
            ♾️ Play Endless Pantheon
          </button>
          <button
            className="hud-btn"
            style={{ padding: '8px 16px', fontSize: 12, color: '#cbd5e1' }}
            onClick={onOpenHelp}
          >
            ❓ How to Play & Hotkeys
          </button>
        </div>

        <div
          style={{
            marginTop: 22,
            paddingTop: 14,
            borderTop: '1px solid rgba(148, 163, 184, 0.2)',
            display: 'flex',
            justifyContent: 'center',
            gap: 18,
            fontSize: 11,
            color: '#94a3b8',
          }}
        >
          <span>⚡ 18 Mythic Units</span>
          <span>⚒️ 10 Relic Recipes</span>
          <span>✨ 12 Pantheon Augments</span>
        </div>
      </div>
    </div>
  );
};
