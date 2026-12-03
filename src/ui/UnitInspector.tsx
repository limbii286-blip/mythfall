import React from 'react';
import { ITEM_DEFS } from '../data/items';
import { ROUNDS } from '../data/rounds';
import { TRAIT_DEFS } from '../data/traits';
import { GameState, MAX_ITEMS_PER_UNIT } from '../data/types';
import { UNIT_DEFS } from '../data/units';
import { CombatSimulator } from '../engine/combat';
import { getUnitSellValue } from '../engine/shop';
import { computeUnitStats } from '../engine/stats';

interface UnitInspectorProps {
  state: GameState;
  combatSim: CombatSimulator | null;
  selectedUnitId: string | null;
  isEnemy: boolean;
  onUnequipItem: (unitInstanceId: string, itemIndex: number) => void;
  onSellUnit: (unitInstanceId: string) => void;
  onClose: () => void;
}

export const UnitInspector: React.FC<UnitInspectorProps> = ({
  state,
  combatSim,
  selectedUnitId,
  isEnemy,
  onUnequipItem,
  onSellUnit,
  onClose,
}) => {
  if (!selectedUnitId) return null;

  let unitId = '';
  let star: 1 | 2 | 3 = 1;
  let items = [] as GameState['itemInventory'];
  let liveHp: number | null = null;
  let maxHp = 0;
  let ad = 0;
  let ap = 0;
  let as = 0;
  let armor = 0;
  let range = 1;
  let mana = 0;
  let maxMana = 100;
  let ownedUnit = state.units.find((u) => u.instanceId === selectedUnitId);

  if (state.phase === 'COMBAT' && combatSim) {
    const cu = combatSim.units.find((u) => u.instanceId === selectedUnitId);
    if (cu) {
      unitId = cu.unitId;
      star = cu.star;
      items = cu.items;
      liveHp = Math.round(cu.hp);
      maxHp = cu.maxHp;
      ad = cu.ad;
      ap = cu.ap;
      as = cu.attackSpeed;
      armor = cu.armor;
      range = cu.range;
      mana = Math.round(cu.mana);
      maxMana = cu.maxMana;
    }
  }

  if (!unitId && ownedUnit) {
    unitId = ownedUnit.unitId;
    star = ownedUnit.star;
    items = ownedUnit.items;
    const isFrontline =
      ownedUnit.slot.type === 'board' && (ownedUnit.slot.row === 3 || ownedUnit.slot.row === 4);
    const stats = computeUnitStats({
      unitId,
      star,
      items,
      activeTraits: ownedUnit.slot.type === 'board' ? state.activeTraits : [],
      augments: state.augments,
      isFrontline,
    });
    maxHp = stats.maxHp;
    ad = stats.ad;
    ap = stats.ap;
    as = stats.attackSpeed;
    armor = stats.armor;
    range = stats.range;
    mana = stats.startMana;
    maxMana = stats.maxMana;
  }

  if (!unitId && isEnemy && selectedUnitId.startsWith('preview_enemy_')) {
    const idx = Number(selectedUnitId.replace('preview_enemy_', ''));
    const roundDef = ROUNDS[Math.min(ROUNDS.length - 1, Math.max(0, state.round - 1))];
    const spec = roundDef?.enemyUnits[idx];
    if (spec) {
      unitId = spec.unitId;
      star = spec.star;
      items = spec.items ?? [];
      const stats = computeUnitStats({
        unitId,
        star,
        items,
        activeTraits: [],
        augments: [],
        isFrontline: false,
      });
      maxHp = stats.maxHp;
      ad = stats.ad;
      ap = stats.ap;
      as = stats.attackSpeed;
      armor = stats.armor;
      range = stats.range;
      mana = stats.startMana;
      maxMana = stats.maxMana;
    }
  }

  if (!unitId) return null;
  const def = UNIT_DEFS[unitId];
  if (!def) return null;

  const myth = TRAIT_DEFS[def.mythology];
  const roles = def.roles.map((r) => TRAIT_DEFS[r]);

  return (
    <div
      className="hud-panel"
      style={{
        position: 'absolute',
        top: 76,
        right: 12,
        width: 248,
        padding: 12,
        pointerEvents: 'auto',
        zIndex: 18,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 14, color: isEnemy ? '#fb7185' : '#fde047' }}>
            {def.name} {'★'.repeat(star)}
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>
            {def.identity} · {def.combatRole} · {def.cost}g
          </div>
        </div>
        <button
          className="hud-btn"
          style={{ padding: '2px 7px', fontSize: 11 }}
          onClick={onClose}
        >
          ✕
        </button>
      </div>

      {/* Traits */}
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
        <span
          style={{
            fontSize: 10,
            padding: '2px 6px',
            borderRadius: 5,
            background: 'rgba(255,255,255,0.08)',
            color: myth.color,
          }}
        >
          {myth.icon} {myth.name}
        </span>
        {roles.map((r) => (
          <span
            key={r.id}
            style={{
              fontSize: 10,
              padding: '2px 6px',
              borderRadius: 5,
              background: 'rgba(255,255,255,0.08)',
              color: r.color,
            }}
          >
            {r.icon} {r.name}
          </span>
        ))}
      </div>

      {/* Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '4px 8px',
          marginTop: 10,
          fontSize: 11,
          background: 'rgba(15, 23, 42, 0.55)',
          padding: 8,
          borderRadius: 7,
        }}
      >
        <div>❤️ HP: {liveHp !== null ? `${liveHp}/${maxHp}` : maxHp}</div>
        <div>💧 Mana: {mana}/{maxMana}</div>
        <div>⚔️ AD: {ad}</div>
        <div>✨ AP: {ap}</div>
        <div>⚡ AS: {as}</div>
        <div>🛡️ Armor: {armor}</div>
        <div>🎯 Range: {range}</div>
      </div>

      {/* Ability */}
      <div style={{ marginTop: 10, fontSize: 11, lineHeight: 1.4 }}>
        <div style={{ fontWeight: 700, color: '#fde047' }}>{def.abilityName}</div>
        <div style={{ color: '#cbd5e1', marginTop: 2 }}>{def.abilityDesc}</div>
      </div>

      {/* Equipped Relics */}
      <div style={{ marginTop: 10 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', marginBottom: 4 }}>
          EQUIPPED RELICS ({items.length}/{MAX_ITEMS_PER_UNIT})
          {!isEnemy && state.phase === 'PREP' && items.length > 0 && ' — Click to unequip'}
        </div>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {items.length === 0 ? (
            <span style={{ fontSize: 11, color: '#64748b' }}>None</span>
          ) : (
            items.map((itemId, idx) => {
              const item = ITEM_DEFS[itemId];
              return (
                <button
                  key={`${itemId}_${idx}`}
                  className="hud-btn"
                  disabled={isEnemy || state.phase !== 'PREP'}
                  title={`${item.name}: ${item.description}`}
                  onClick={() => ownedUnit && onUnequipItem(ownedUnit.instanceId, idx)}
                  style={{ padding: '4px 7px', fontSize: 11, borderColor: item.color }}
                >
                  {item.icon} {item.name}
                </button>
              );
            })
          )}
        </div>
      </div>

      {!isEnemy && ownedUnit && (
        <button
          className="hud-btn"
          style={{
            marginTop: 10,
            width: '100%',
            padding: '6px',
            fontSize: 11,
            borderColor: '#f43f5e',
          }}
          onClick={() => onSellUnit(ownedUnit.instanceId)}
        >
          Sell for +{getUnitSellValue(ownedUnit)}g
        </button>
      )}
    </div>
  );
};
