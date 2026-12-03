import React, { useState } from 'react';
import { ITEM_DEFS } from '../data/items';
import { GamePhase, ItemId } from '../data/types';

interface ItemInventoryProps {
  items: ItemId[];
  selectedItem: ItemId | null;
  phase: GamePhase;
  onSelectItem: (item: ItemId | null) => void;
}

export const ItemInventory: React.FC<ItemInventoryProps> = ({
  items,
  selectedItem,
  phase,
  onSelectItem,
}) => {
  const [hovered, setHovered] = useState<ItemId | null>(null);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 162,
        left: 12,
        width: 220,
        pointerEvents: 'none',
        zIndex: 18,
      }}
    >
      {hovered && (
        <div
          className="hud-panel"
          style={{
            marginBottom: 8,
            padding: 9,
            fontSize: 11,
            lineHeight: 1.4,
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontWeight: 700, color: '#fbbf24' }}>
            {ITEM_DEFS[hovered].icon} {ITEM_DEFS[hovered].name}
          </div>
          <div style={{ color: '#cbd5e1', marginTop: 3 }}>{ITEM_DEFS[hovered].description}</div>
        </div>
      )}

      <div className="hud-panel" style={{ padding: '9px 10px', pointerEvents: 'auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 6,
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.07em',
              color: '#fbbf24',
              textTransform: 'uppercase',
            }}
          >
            Mythic Relics ({items.length})
          </span>
          {selectedItem && (
            <button
              className="hud-btn"
              style={{ fontSize: 10, padding: '2px 6px' }}
              onClick={() => onSelectItem(null)}
            >
              Cancel
            </button>
          )}
        </div>

        {selectedItem && (
          <div style={{ fontSize: 10, color: '#fde047', marginBottom: 6 }}>
            Click an allied unit to equip {ITEM_DEFS[selectedItem].name}.
          </div>
        )}

        {items.length === 0 ? (
          <div style={{ fontSize: 11, color: '#94a3b8' }}>No unequipped relics.</div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {items.map((itemId, idx) => {
              const def = ITEM_DEFS[itemId];
              const isSelected = selectedItem === itemId;
              return (
                <button
                  key={`${itemId}_${idx}`}
                  className="hud-btn"
                  disabled={phase !== 'PREP'}
                  onMouseEnter={() => setHovered(itemId)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => onSelectItem(isSelected ? null : itemId)}
                  style={{
                    padding: '5px 8px',
                    fontSize: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    borderColor: isSelected ? '#fde047' : def.color,
                    background: isSelected ? 'rgba(245, 158, 11, 0.3)' : undefined,
                  }}
                >
                  <span>{def.icon}</span>
                  <span style={{ fontSize: 10 }}>{def.shortTag}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
