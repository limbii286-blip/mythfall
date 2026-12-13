import React from 'react';
import { BASE_COMPONENT_IDS, ITEM_DEFS, combineComponents } from '../data/items';

interface RecipeModalProps {
  open: boolean;
  onClose: () => void;
}

export const RecipeModal: React.FC<RecipeModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(5, 8, 20, 0.78)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 55,
        padding: 20,
      }}
      onClick={onClose}
    >
      <div
        className="hud-panel"
        style={{ padding: 20, maxWidth: 680, width: '100%' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, color: '#fde047', fontSize: 17 }}>⚒️ Mythic Relic Forge Recipes</h3>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
              Equip any 2 Base Components onto the same unit to automatically forge a Legendary Relic.
            </div>
          </div>
          <button className="hud-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '110px repeat(4, 1fr)',
            gap: 6,
            fontSize: 11,
          }}
        >
          <div />
          {BASE_COMPONENT_IDS.map((colId) => {
            const c = ITEM_DEFS[colId];
            return (
              <div
                key={colId}
                style={{
                  padding: '6px 4px',
                  textAlign: 'center',
                  background: 'rgba(30, 41, 59, 0.7)',
                  borderRadius: 6,
                  border: `1px solid ${c.color}`,
                }}
              >
                <div style={{ fontSize: 16 }}>{c.icon}</div>
                <div style={{ fontWeight: 700, fontSize: 10 }}>{c.name}</div>
              </div>
            );
          })}

          {BASE_COMPONENT_IDS.map((rowId) => {
            const r = ITEM_DEFS[rowId];
            return (
              <React.Fragment key={rowId}>
                <div
                  style={{
                    padding: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'rgba(30, 41, 59, 0.7)',
                    borderRadius: 6,
                    border: `1px solid ${r.color}`,
                  }}
                >
                  <span style={{ fontSize: 15 }}>{r.icon}</span>
                  <span style={{ fontWeight: 700, fontSize: 10 }}>{r.name}</span>
                </div>
                {BASE_COMPONENT_IDS.map((colId) => {
                  const resId = combineComponents(rowId, colId);
                  if (!resId) return <div key={colId} />;
                  const res = ITEM_DEFS[resId];
                  return (
                    <div
                      key={colId}
                      title={res.description}
                      style={{
                        padding: '6px 5px',
                        borderRadius: 6,
                        background: 'rgba(15, 23, 42, 0.85)',
                        border: `1px solid ${res.color}`,
                        textAlign: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 2,
                      }}
                    >
                      <span style={{ fontSize: 15 }}>{res.icon}</span>
                      <span style={{ fontWeight: 700, fontSize: 10, color: '#f8fafc' }}>{res.name}</span>
                      <span style={{ fontSize: 9, color: '#94a3b8' }}>{res.shortTag}</span>
                    </div>
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
