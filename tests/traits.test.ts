import { describe, expect, it } from 'vitest';
import { OwnedUnit } from '../src/data/types';
import { computeUnitStats } from '../src/engine/stats';
import { computeActiveTraits, getTraitTier } from '../src/engine/traits';

describe('Traits & Stats Engine', () => {
  it('counts only unique unitId species on board toward trait thresholds', () => {
    const board: OwnedUnit[] = [
      { instanceId: '1', unitId: 'satyr', star: 1, slot: { type: 'board', row: 3, col: 0 }, items: [] },
      { instanceId: '2', unitId: 'satyr', star: 1, slot: { type: 'board', row: 3, col: 1 }, items: [] },
      { instanceId: '3', unitId: 'harpy', star: 1, slot: { type: 'board', row: 5, col: 0 }, items: [] },
      // Bench unit should NOT count
      { instanceId: '4', unitId: 'centaur', star: 1, slot: { type: 'bench', index: 0 }, items: [] },
    ];

    const traits = computeActiveTraits(board);
    expect(getTraitTier(traits, 'greek')).toBe(1); // satyr + harpy = 2 unique
    const greek = traits.find((t) => t.def.id === 'greek');
    expect(greek?.count).toBe(2);
    expect(getTraitTier(traits, 'duelist')).toBe(0); // satyr counted once -> 1/2
  });

  it('applies trait, item, and augment bonuses to computed unit stats', () => {
    const board: OwnedUnit[] = [
      { instanceId: '1', unitId: 'draugr', star: 1, slot: { type: 'board', row: 3, col: 0 }, items: ['aegis_plate'] },
      { instanceId: '2', unitId: 'scarab', star: 1, slot: { type: 'board', row: 3, col: 1 }, items: [] },
    ];
    const traits = computeActiveTraits(board);
    expect(getTraitTier(traits, 'vanguard')).toBe(1);

    const stats = computeUnitStats({
      unitId: 'draugr',
      star: 1,
      items: ['aegis_plate'],
      activeTraits: traits,
      augments: ['titans_vigor', 'divine_vanguard'],
      isFrontline: true,
    });

    // Base 700 + Aegis 200 + Titan's Vigor 180 = 1080
    expect(stats.maxHp).toBe(1080);
    // Base 34 + Aegis 35 + Vanguard(1) 30 + Titan's Vigor 15 = 114
    expect(stats.armor).toBe(114);
    // Vanguard(1) 160 + Divine Vanguard 260 = 420
    expect(stats.startShield).toBe(420);
  });
});
