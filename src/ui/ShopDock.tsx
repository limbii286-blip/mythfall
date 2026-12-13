import React from 'react';
import { FACTION_CARD_BG } from '../assets/mythicArt';
import { AUGMENT_DEFS } from '../data/augments';
import {
  MAX_LEVEL,
  SHOP_ODDS_BY_LEVEL,
  XP_COST_GOLD,
  calculateInterest,
} from '../data/economy';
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
  onToggleLock: () => void;
  onSellSelected: () => void;
}

const TIER_COLORS = ['#94a3b8', '#4ade80', '#60a5fa', '#c084fc', '#fbbf24'];

export const ShopDock: React.FC<ShopDockProps> = ({
  state,
  rerollCost,
  selectedUnitId,
  onBuyUnit,
  onReroll,
  onBuyXp,
  onToggleLock,
  onSellSelected,
}) => {
  const selectedUnit = selectedUnitId
    ? state.units.find((u) => u.instanceId === selectedUnitId)
    : undefined;
  const odds = SHOP_ODDS_BY_LEVEL[Math.min(7, Math.max(3, state.level))];
  const interest = calculateInterest(state.gold);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 8,
        left: 10,
        right: 10,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 20,
      }}
    >
      {/* Top Utility Strip: Interest Orbs, Tier Odds, Lock Shop */}
      <div
        className="hud-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          padding: '4px 12px',
          marginBottom: 4,
          borderRadius: '8px 8px 4px 4px',
          pointerEvents: 'auto',
          maxWidth: 1120,
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
          <span style={{ color: '#fde047', fontWeight: 800 }}>🪙 {state.gold}g</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 3 }} title="Interest Coins (+1g per 10g saved, max +5g)">
            {[0, 1, 2, 3, 4].map((idx) => (
              <span
                key={idx}
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  background: idx < interest ? '#fbbf24' : '#1e293b',
                  border: `1px solid ${idx < interest ? '#fde047' : '#475569'}`,
                  boxShadow: idx < interest ? '0 0 6px #f59e0b' : 'none',
                }}
              />
            ))}
            <span style={{ color: '#94a3b8', fontSize: 10, marginLeft: 3 }}>+{interest}g/rd</span>
          </div>
        </div>

        {/* Shop Odds */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10 }}>
          <span style={{ color: '#94a3b8', fontWeight: 600 }}>Odds:</span>
          {odds.map((pct, i) => (
            <span key={i} style={{ color: TIER_COLORS[i], fontWeight: 700 }}>
              {i + 1}g: {pct}%
            </span>
          ))}
        </div>

        <button
          className="hud-btn"
          onClick={onToggleLock}
          title="Lock/Unlock Shop (L)"
          style={{
            padding: '2px 8px',
            fontSize: 10,
            borderColor: state.shopLocked ? '#fbbf24' : 'rgba(148, 163, 184, 0.35)',
            background: state.shopLocked ? 'rgba(245, 158, 11, 0.25)' : undefined,
          }}
        >
          {state.shopLocked ? '🔒 Locked [L]' : '🔓 Lock [L]'}
        </button>
      </div>

      {/* Main Shop Dock */}
      <div
        className="hud-panel"
        style={{
          display: 'flex',
          alignItems: 'stretch',
          gap: 9,
          padding: 9,
          pointerEvents: 'auto',
          maxWidth: 1120,
          width: '100%',
        }}
      >
        {/* Left: Level, XP, Reroll, Augments */}
        <div
          style={{
            width: 162,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 5,
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
              <span style={{ color: '#fbbf24' }}>Level {state.level}</span>
              <span style={{ color: '#94a3b8', fontSize: 10 }}>
                {state.level >= MAX_LEVEL ? 'MAX' : `${state.xp}/${state.xpToNext} XP`}
              </span>
            </div>
            <div
              style={{
                height: 5,
                background: '#1e293b',
                borderRadius: 4,
                overflow: 'hidden',
                marginTop: 3,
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

          <div style={{ display: 'flex', gap: 5 }}>
            <button
              className="hud-btn"
              style={{ flex: 1, padding: '6px 4px', fontSize: 10.5 }}
              disabled={state.level >= MAX_LEVEL || state.gold < XP_COST_GOLD}
              onClick={onBuyXp}
              title="Buy 4 XP (F)"
            >
              XP ({XP_COST_GOLD}g) [F]
            </button>
            <button
              className="hud-btn hud-btn-gold"
              style={{ flex: 1, padding: '6px 4px', fontSize: 10.5 }}
              disabled={state.gold < rerollCost}
              onClick={onReroll}
              title="Reroll Shop (D)"
            >
              Roll ({rerollCost}g) [D]
            </button>
          </div>

          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {state.augments.map((augId) => {
              const aug = AUGMENT_DEFS[augId];
              return (
                <div
                  key={augId}
                  title={`${aug.name}: ${aug.description}`}
                  style={{
                    fontSize: 9.5,
                    padding: '2px 5px',
                    borderRadius: 4,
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
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 7 }}>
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
                  padding: '7px 8px',
                  borderRadius: 8,
                  borderWidth: 1.5,
                  borderStyle: 'solid',
                  backgroundColor: '#0e1326',
                  backgroundImage: FACTION_CARD_BG[def.mythology],
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  opacity: canAfford ? 1 : 0.58,
                  cursor: canAfford ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 3,
                  color: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 11.5, lineHeight: 1.15 }}>{def.name}</span>
                  <span
                    className={`cost-badge-${def.cost}`}
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      padding: '1px 5px',
                      borderRadius: 8,
                      color: '#fff',
                    }}
                  >
                    {def.cost}g
                  </span>
                </div>

                <div style={{ fontSize: 9.5, color: '#94a3b8' }}>
                  {def.identity} · {def.combatRole}
                </div>

                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 9.5, color: mythTrait.color }}>
                    {mythTrait.icon} {mythTrait.name}
                  </span>
                  {roleTraits.map((rt) => (
                    <span key={rt.id} style={{ fontSize: 9.5, color: rt.color }}>
                      {rt.icon} {rt.name}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    fontSize: 9.5,
                    color: '#cbd5e1',
                    lineHeight: 1.25,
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
                      fontSize: 9.5,
                      fontWeight: 800,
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
        <div style={{ width: 106, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <button
            className="hud-btn"
            disabled={!selectedUnit}
            onClick={onSellSelected}
            title="Sell Selected Unit (E)"
            style={{
              height: '100%',
              padding: '6px',
              fontSize: 11,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              borderColor: selectedUnit ? '#f43f5e' : undefined,
            }}
          >
            <span style={{ fontSize: 16 }}>💰</span>
            <span>{selectedUnit ? 'Sell [E]' : 'Select Unit'}</span>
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
