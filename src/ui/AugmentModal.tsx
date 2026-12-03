import React from 'react';
import { AUGMENT_DEFS } from '../data/augments';
import { AugmentId } from '../data/types';

interface AugmentModalProps {
  choices: AugmentId[];
  round: number;
  onSelect: (id: AugmentId) => void;
}

export const AugmentModal: React.FC<AugmentModalProps> = ({ choices, round, onSelect }) => {
  if (choices.length === 0) return null;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(5, 8, 20, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 40,
        padding: 20,
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div
          style={{
            fontSize: 12,
            letterSpacing: '0.14em',
            color: '#c084fc',
            fontWeight: 800,
            textTransform: 'uppercase',
          }}
        >
          Round {round} Blessing
        </div>
        <h2 style={{ margin: '6px 0 4px', fontSize: 26, color: '#fde047' }}>
          Choose a Mythic Augment
        </h2>
        <div style={{ fontSize: 13, color: '#cbd5e1' }}>
          Select one permanent boon for your Pantheon.
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(220px, 265px))',
          gap: 16,
        }}
      >
        {choices.map((id) => {
          const aug = AUGMENT_DEFS[id];
          return (
            <button
              key={id}
              className="hud-panel hud-btn"
              onClick={() => onSelect(id)}
              style={{
                padding: '20px 16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 10,
                border: '1.5px solid rgba(192, 132, 252, 0.6)',
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  color: '#c084fc',
                  background: 'rgba(168, 85, 247, 0.16)',
                  padding: '3px 9px',
                  borderRadius: 12,
                }}
              >
                {aug.category}
              </div>
              <div style={{ fontSize: 36 }}>{aug.icon}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#fde047' }}>{aug.name}</div>
              <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>
                {aug.description}
              </div>
              <div
                style={{
                  marginTop: 'auto',
                  padding: '6px 14px',
                  borderRadius: 6,
                  background: 'rgba(217, 119, 6, 0.35)',
                  border: '1px solid #fbbf24',
                  fontSize: 12,
                  color: '#fffbeb',
                }}
              >
                Select Augment
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
