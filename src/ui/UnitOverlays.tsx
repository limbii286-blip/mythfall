import React from 'react';
import { ITEM_DEFS } from '../data/items';
import { FloatingTextEvent, ProjectedUnitOverlay } from '../scene/ArenaScene';

interface UnitOverlaysProps {
  overlays: ProjectedUnitOverlay[];
  floatingTexts: FloatingTextEvent[];
}

export const UnitOverlays: React.FC<UnitOverlaysProps> = ({ overlays, floatingTexts }) => {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 10,
      }}
    >
      {overlays.map((u) => {
        const hpPct = Math.max(0, Math.min(100, (u.hp / Math.max(1, u.maxHp)) * 100));
        const shieldPct = Math.max(0, Math.min(100, (u.shield / Math.max(1, u.maxHp)) * 100));
        const manaPct = Math.max(0, Math.min(100, (u.mana / Math.max(1, u.maxMana)) * 100));

        return (
          <div
            key={u.instanceId}
            style={{
              position: 'absolute',
              left: u.screenX,
              top: u.screenY,
              transform: 'translate(-50%, -100%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
            }}
          >
            {/* Star & Item badges */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 900,
                  color: u.star === 3 ? '#fde047' : u.star === 2 ? '#f59e0b' : '#cbd5e1',
                  textShadow: '0 1px 3px #000',
                }}
              >
                {'★'.repeat(u.star)}
              </span>
              {u.items.map((itemId, idx) => (
                <span
                  key={`${itemId}_${idx}`}
                  style={{
                    fontSize: 10,
                    background: 'rgba(15, 23, 42, 0.85)',
                    border: `1px solid ${ITEM_DEFS[itemId].color}`,
                    borderRadius: 4,
                    padding: '0 2px',
                  }}
                >
                  {ITEM_DEFS[itemId].icon}
                </span>
              ))}
            </div>

            {/* Health & Mana Bars */}
            {!u.isBench && (
              <div
                style={{
                  width: 54,
                  background: 'rgba(9, 11, 22, 0.88)',
                  border: u.isSelected
                    ? '1.5px solid #fde047'
                    : '1px solid rgba(255,255,255,0.28)',
                  borderRadius: 4,
                  padding: 1,
                }}
              >
                <div style={{ position: 'relative', height: 6, background: '#1e293b', borderRadius: 2, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${hpPct}%`,
                      height: '100%',
                      background: u.team === 'player' ? '#22c55e' : '#ef4444',
                    }}
                  />
                  {shieldPct > 0 && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        width: `${shieldPct}%`,
                        height: '100%',
                        background: 'rgba(248, 250, 252, 0.8)',
                      }}
                    />
                  )}
                </div>
                <div style={{ height: 3, background: '#0f172a', marginTop: 1, borderRadius: 2, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${manaPct}%`,
                      height: '100%',
                      background: '#38bdf8',
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}

      {floatingTexts.map((ft) => (
        <div
          key={ft.id}
          className="floating-dmg"
          style={{
            position: 'absolute',
            left: ft.screenX,
            top: ft.screenY,
            color: ft.color,
            fontWeight: 800,
            fontSize: 13,
            textShadow: '0 1px 4px #000',
          }}
        >
          {ft.text}
        </div>
      ))}
    </div>
  );
};
