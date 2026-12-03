import React from 'react';
import { AUGMENT_DEFS } from '../data/augments';
import { MAX_LEVEL, XP_COST_GOLD } from '../data/economy';
import { TRAIT_DEFS } from '../data/traits';
import { GameState } from '../data/types';
import { UNIT_DEFS } from '../data/units';
import { getOwnedCopyInfo, getUnitSellValue } from '../engine/shop';

interface ShopDockProps {
  state: GameState;
  rerollCost: number;
  selectedUnitId: string | null;
  onBuyUnit: (slotIndex: number) => void;
  onReroll: () => void;
  onBuyXp: () => void;
  onSellSelected: () => void;
}

export const ShopDock: React.FC<ShopDockProps> = ({
  state,
  rerollCost,
  selectedUnitId,
  onBuyUnit,
  onReroll,
  onBuyXp,
  onSellSelected,
}) => {
  const selectedUnit = selectedUnitId
    ? state.units.find((u) => u.instanceId === selectedUnitId)
    : undefined;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 10,
        left: 12,
        right: 12,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 20,
      }}
    >
      <div
        className="hud-panel"
        style={{
          display: 'flex',
          alignItems: 'stretch',
          gap: 10,
          padding: 10,
          pointerEvents: 'auto',
          maxWidth: 1120,
          width: '100%',
        }}
      >
        {/* Left: Level, XP, Reroll, Augments */}
        <div
          style={{
            width: 165,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
              <span style={{ color: '#fbbf24' }}>Level {state.level}</span>
              <span style={{ color: '#94a3b8', fontSize: 11 }}>
                {state.level >= MAX_LEVEL ? 'MAX' : `${state.xp}/${state.xpToNext} XP`}
              </span>
            </div>
            <div
              style={{
                height: 5,
                background: '#1e293b',
                borderRadius: 4,
                overflow: 'hidden',
                marginTop: 4,
              }}
            >
              <div
                style={{
                  width:
                    state.level >= MAX_LEVEL
                      ? '100%'
                      : `${Math.min(100, (state.xp / Math.max(1, state.xpToNext)) * 100)}%`,
                  height: '100%',
                  background: '#38bdf8',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="hud-btn"
              style={{ flex: 1, padding: '7px 6px', fontSize: 11 }}
              disabled={state.level >= MAX_LEVEL || state.gold < XP_COST_GOLD}
              onClick={onBuyXp}
            >
              Buy XP ({XP_COST_GOLD}g)
            </button>
            <button
              className="hud-btn hud-btn-gold"
              style={{ flex: 1, padding: '7px 6px', fontSize: 11 }}
              disabled={state.gold < rerollCost}
              onClick={onReroll}
            >
              Reroll ({rerollCost}g)
            </button>
          </div>

          {/* Chosen Augments */}
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {state.augments.map((augId) => {
              const aug = AUGMENT_DEFS[augId];
              return (
                <div
                  key={augId}
                  title={`${aug.name}: ${aug.description}`}
                  style={{
                    fontSize: 10,
                    padding: '2px 6px',
                    borderRadius: 5,
                    background: 'rgba(168, 85, 247, 0.2)',
                    border: '1px solid rgba(192, 132, 252, 0.45)',
                    color: '#e9d5ff',
                  }}
                >
                  {aug.icon} {aug.name}
                </div>
              );
            })}
          </div>
        </div>

        {/* Center: 5 Shop Unit Cards */}
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          {state.shop.map((offer) => {
            if (offer.sold) {
              return (
                <div
                  key={offer.slotIndex}
                  style={{
                    borderRadius: 8,
                    border: '1px dashed rgba(148, 163, 184, 0.25)',
                    background: 'rgba(15, 23, 42, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    color: '#64748b',
                  }}
                >
                  Summoned
                </div>
              );
            }

            const def = UNIT_DEFS[offer.unitId];
            const canAfford = state.gold >= def.cost;
            const copyInfo = getOwnedCopyInfo(state.units, def.id);
            const mythTrait = TRAIT_DEFS[def.mythology];
            const roleTraits = def.roles.map((r) => TRAIT_DEFS[r]);

            return (
              <button
                key={offer.slotIndex}
                onClick={() => onBuyUnit(offer.slotIndex)}
                className={`cost-${def.cost}`}
                style={{
                  textAlign: 'left',
                  padding: '8px 9px',
                  borderRadius: 8,
                  borderWidth: 1.5,
                  borderStyle: 'solid',
                  background: canAfford
                    ? 'linear-gradient(180deg, rgba(30, 39, 73, 0.96), rgba(15, 20, 40, 0.98))'
                    : 'rgba(15, 20, 38, 0.65)',
                  opacity: canAfford ? 1 : 0.6,
                  cursor: canAfford ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 4,
                  color: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 12, lineHeight: 1.2 }}>{def.name}</span>
                  <span
                    className={`cost-badge-${def.cost}`}
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '1px 6px',
                      borderRadius: 10,
                      color: '#fff',
                    }}
                  >
                    {def.cost}g
                  </span>
                </div>

                <div style={{ fontSize: 10, color: '#94a3b8' }}>
                  {def.identity} · {def.combatRole}
                </div>

                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 10, color: mythTrait.color }}>
                    {mythTrait.icon} {mythTrait.name}
                  </span>
                  {roleTraits.map((rt) => (
                    <span key={rt.id} style={{ fontSize: 10, color: rt.color }}>
                      {rt.icon} {rt.name}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    fontSize: 10,
                    color: '#cbd5e1',
                    lineHeight: 1.3,
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                  }}
                >
                  <strong style={{ color: '#fde047' }}>{def.abilityName}:</strong> {def.abilityDesc}
                </div>

                {(copyInfo.star1Count > 0 || copyInfo.star2Count > 0) && (
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: copyInfo.readyToMerge ? '#fde047' : '#38bdf8',
                    }}
                  >
                    {copyInfo.readyToMerge
                      ? '★2 UPGRADE READY!'
                      : `Owned: ${copyInfo.star1Count}/3 ★1`}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Sell Selected Unit */}
        <div style={{ width: 118, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <button
            className="hud-btn"
            disabled={!selectedUnit}
            onClick={onSellSelected}
            style={{
              height: '100%',
              padding: '8px',
              fontSize: 12,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              borderColor: selectedUnit ? '#f43f5e' : undefined,
            }}
          >
            <span style={{ fontSize: 18 }}>💰</span>
            <span>{selectedUnit ? 'Sell Unit' : 'Select to Sell'}</span>
            {selectedUnit && (
              <span style={{ color: '#fde047', fontWeight: 800 }}>
                +{getUnitSellValue(selectedUnit)}g
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
