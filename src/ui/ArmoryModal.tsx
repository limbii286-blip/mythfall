import React from 'react';
import { ArmoryChoice } from '../data/types';

interface ArmoryModalProps {
  choices: ArmoryChoice[];
  round: number;
  onSelect: (choiceId: string) => void;
}

export const ArmoryModal: React.FC<ArmoryModalProps> = ({ choices, round, onSelect }) => {
  if (choices.length === 0) return null;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(5, 8, 20, 0.74)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 42,
        padding: 20,
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 18 }}>
        <div
          style={{
            fontSize: 11,
            letterSpacing: '0.16em',
            color: '#fbbf24',
            fontWeight: 800,
            textTransform: 'uppercase',
          }}
        >
          Round {round} Vault
        </div>
        <h2 style={{ margin: '5px 0 4px', fontSize: 25, color: '#fde047' }}>
          Mythic Armory
        </h2>
        <div style={{ fontSize: 13, color: '#cbd5e1' }}>
          Claim one Relic bundle from the Celestial Forge.
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(210px, 255px))',
          gap: 14,
        }}
      >
        {choices.map((c) => (
          <button
            key={c.id}
            className="hud-panel hud-btn"
            onClick={() => onSelect(c.id)}
            style={{
              padding: '18px 15px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 10,
              border: '1.5px solid rgba(251, 191, 36, 0.55)',
            }}
          >
            <div style={{ fontSize: 34 }}>{c.icon}</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#fde047' }}>{c.title}</div>
            <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.45 }}>{c.description}</div>
            <div
              style={{
                marginTop: 'auto',
                padding: '5px 12px',
                borderRadius: 6,
                background: 'rgba(217, 119, 6, 0.35)',
                border: '1px solid #fbbf24',
                fontSize: 11,
                color: '#fffbeb',
              }}
            >
              Claim Reward
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
