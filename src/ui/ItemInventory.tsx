import React, { useState } from 'react';
import { ITEM_DEFS } from '../data/items';
import { GamePhase, ItemId } from '../data/types';

interface ItemInventoryProps {
  items: ItemId[];
  selectedItem: ItemId | null;
  phase: GamePhase;
  onSelectItem: (item: ItemId | null) => void;
  onOpenRecipes: () => void;
}

export const ItemInventory: React.FC<ItemInventoryProps> = ({
  items,
  selectedItem,
  phase,
  onSelectItem,
  onOpenRecipes,
}) => {
  const [hovered, setHovered] = useState<ItemId | null>(null);

  return (
    <div style={{ position: 'relative', pointerEvents: 'none' }}>
      {hovered && (
        <div
          className="hud-panel"
          style={{
            position: 'absolute',
            left: '104%',
            bottom: 0,
            width: 225,
            padding: 9,
            fontSize: 11,
            lineHeight: 1.4,
            pointerEvents: 'none',
            zIndex: 30,
          }}
        >
          <div style={{ fontWeight: 700, color: '#fbbf24' }}>
            {ITEM_DEFS[hovered].icon} {ITEM_DEFS[hovered].name}
          </div>
          <div style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', marginTop: 1 }}>
            {ITEM_DEFS[hovered].tier === 'component' ? 'Base Component' : 'Legendary Relic'}
          </div>
          <div style={{ color: '#cbd5e1', marginTop: 4 }}>{ITEM_DEFS[hovered].description}</div>
        </div>
      )}

      <div className="hud-panel" style={{ padding: '8px 9px', pointerEvents: 'auto' }}>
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
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: '0.07em',
              color: '#fbbf24',
              textTransform: 'uppercase',
            }}
          >
            Relics ({items.length})
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="hud-btn"
              style={{ fontSize: 10, padding: '2px 6px' }}
              onClick={onOpenRecipes}
              title="View Component Recipes"
            >
              ⚒️ Recipes
            </button>
            {selectedItem && (
              <button
                className="hud-btn"
                style={{ fontSize: 10, padding: '2px 6px' }}
                onClick={() => onSelectItem(null)}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {selectedItem && (
          <div style={{ fontSize: 10, color: '#fde047', marginBottom: 5 }}>
            Click an allied unit to equip {ITEM_DEFS[selectedItem].name}.
          </div>
        )}

        {items.length === 0 ? (
          <div style={{ fontSize: 11, color: '#94a3b8' }}>No unequipped relics.</div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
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
                    padding: '4px 7px',
                    fontSize: 11,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    borderColor: isSelected ? '#fde047' : def.color,
                    borderStyle: def.tier === 'component' ? 'dashed' : 'solid',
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
