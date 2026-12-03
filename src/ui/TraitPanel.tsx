import React, { useState } from 'react';
import { ActiveTraitInfo } from '../data/types';
import { UNIT_DEFS } from '../data/units';

interface TraitPanelProps {
  traits: ActiveTraitInfo[];
}

export const TraitPanel: React.FC<TraitPanelProps> = ({ traits }) => {
  const [hoveredTrait, setHoveredTrait] = useState<ActiveTraitInfo | null>(null);

  return (
    <div
      style={{
        position: 'absolute',
        top: 76,
        left: 12,
        width: 205,
        pointerEvents: 'none',
        zIndex: 18,
      }}
    >
      <div className="hud-panel" style={{ padding: '10px', pointerEvents: 'auto' }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.08em',
            color: '#fbbf24',
            marginBottom: 8,
            textTransform: 'uppercase',
          }}
        >
          Pantheon Traits
        </div>

        {traits.length === 0 ? (
          <div style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.4 }}>
            Deploy units onto the board to activate Mythology & Role synergies.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {traits.map((t) => {
              const tierBg =
                t.activeTier === 2
                  ? 'rgba(245, 158, 11, 0.25)'
                  : t.activeTier === 1
                  ? 'rgba(56, 189, 248, 0.18)'
                  : 'rgba(30, 41, 59, 0.55)';
              const tierBorder =
                t.activeTier === 2
                  ? '#fbbf24'
                  : t.activeTier === 1
                  ? '#38bdf8'
                  : 'rgba(148, 163, 184, 0.25)';

              return (
                <div
                  key={t.def.id}
                  onMouseEnter={() => setHoveredTrait(t)}
                  onMouseLeave={() => setHoveredTrait(null)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '5px 8px',
                    borderRadius: 6,
                    background: tierBg,
                    border: `1px solid ${tierBorder}`,
                    cursor: 'default',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 14 }}>{t.def.icon}</span>
                    <div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: t.activeTier > 0 ? '#f8fafc' : '#94a3b8',
                        }}
                      >
                        {t.def.name}
                      </div>
                      <div style={{ fontSize: 10, color: '#94a3b8' }}>
                        {t.def.thresholds.join(' / ')}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: t.activeTier > 0 ? '#fde047' : '#cbd5e1',
                    }}
                  >
                    {t.count}
                    {t.nextThreshold ? `/${t.nextThreshold}` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tooltip */}
      {hoveredTrait && (
        <div
          className="hud-panel"
          style={{
            marginTop: 8,
            padding: 10,
            fontSize: 11,
            lineHeight: 1.45,
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontWeight: 700, color: '#fbbf24', marginBottom: 4 }}>
            {hoveredTrait.def.icon} {hoveredTrait.def.name} ({hoveredTrait.def.kind})
          </div>
          <div style={{ color: '#cbd5e1', marginBottom: 6 }}>{hoveredTrait.def.description}</div>
          {hoveredTrait.def.thresholds.map((th, idx) => (
            <div
              key={th}
              style={{
                color: hoveredTrait.activeTier >= idx + 1 ? '#4ade80' : '#94a3b8',
                fontWeight: hoveredTrait.activeTier >= idx + 1 ? 700 : 400,
              }}
            >
              ({th}) {hoveredTrait.def.tierSummaries[idx]}
            </div>
          ))}
          <div style={{ marginTop: 6, color: '#94a3b8', fontSize: 10 }}>
            Active: {hoveredTrait.contributingUnitIds.map((id) => UNIT_DEFS[id]?.name).join(', ')}
          </div>
        </div>
      )}
    </div>
  );
};
