import React from 'react';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(5, 8, 20, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 45,
      }}
      onClick={onClose}
    >
      <div
        className="hud-panel"
        style={{ padding: 22, maxWidth: 480, lineHeight: 1.55, fontSize: 13 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0, color: '#fbbf24' }}>How to Play Mythfall</h3>
          <button className="hud-btn" style={{ padding: '3px 9px' }} onClick={onClose}>
            ✕
          </button>
        </div>
        <ul style={{ paddingLeft: 18, margin: 0, color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <li><strong>Summon & Upgrade:</strong> Buy units from the bottom shop. Collecting 3 identical ★1 units automatically merges them into a stronger ★2 unit (and 3 ★2 into ★3)!</li>
          <li><strong>Deploy & Position:</strong> Drag units (or click a unit then click a tile) between your 7 bench pedestals and your front 3 board rows.</li>
          <li><strong>Synergies:</strong> Unique units on your board count toward Mythology (Olympian, Nordic, Solar, Kami) and Role traits.</li>
          <li><strong>Mythic Relics & Forge:</strong> Click a relic in your inventory, then click an allied unit to equip it. Equipping two Base Components onto the same unit automatically forges a Legendary Relic!</li>
          <li><strong>Astral Avatar:</strong> Click anywhere on the outer arena deck (or right-click) to guide Luma around the Celestial Sanctum.</li>
          <li><strong>Hotkeys:</strong> <code>D</code> Reroll · <code>F</code> Buy XP · <code>L</code> Lock Shop · <code>E</code> Sell Unit · <code>Space</code> Start Combat · <code>1/2</code> Combat Speed · <code>Esc</code> Cancel.</li>
        </ul>
      </div>
    </div>
  );
};
