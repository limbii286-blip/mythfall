import { describe, expect, it } from 'vitest';
import { OwnedUnit } from '../src/data/types';
import { canCompleteMergeOnBuy, tryApplyUpgrades } from '../src/engine/upgrades';

function makeUnit(
  instanceId: string,
  unitId: string,
  star: 1 | 2 | 3,
  slot: OwnedUnit['slot'],
  items: OwnedUnit['items'] = []
): OwnedUnit {
  return { instanceId, unitId, star, slot, items };
}

describe('Unit Upgrade System', () => {
  it('merges 3 identical ★1 units into ★2, preferring board anchor', () => {
    const units: OwnedUnit[] = [
      makeUnit('u1', 'satyr', 1, { type: 'bench', index: 0 }, ['sunforge_blade']),
      makeUnit('u2', 'satyr', 1, { type: 'board', row: 4, col: 2 }, ['zephyr_bow']),
      makeUnit('u3', 'satyr', 1, { type: 'bench', index: 1 }),
    ];

    const res = tryApplyUpgrades(units, true);
    expect(res.units).toHaveLength(1);
    expect(res.units[0].instanceId).toBe('u2');
    expect(res.units[0].star).toBe(2);
    expect(res.units[0].slot).toEqual({ type: 'board', row: 4, col: 2 });
    expect(res.units[0].items).toEqual(['zephyr_bow', 'sunforge_blade']);
    expect(res.returnedItems).toHaveLength(0);
    expect(res.upgradedEvents).toHaveLength(1);
  });

  it('cascades ★1 -> ★2 -> ★3 when 9 copies are present and returns overflow items', () => {
    const units: OwnedUnit[] = [
      makeUnit('b1', 'draugr', 2, { type: 'board', row: 3, col: 1 }, ['aegis_plate', 'frost_fang']),
      makeUnit('b2', 'draugr', 2, { type: 'bench', index: 0 }, ['sunforge_blade']),
      makeUnit('s1', 'draugr', 1, { type: 'bench', index: 1 }, ['soul_lantern']),
      makeUnit('s2', 'draugr', 1, { type: 'bench', index: 2 }),
      makeUnit('s3', 'draugr', 1, { type: 'bench', index: 3 }),
    ];

    const res = tryApplyUpgrades(units, true);
    expect(res.units).toHaveLength(1);
    expect(res.units[0].star).toBe(3);
    expect(res.units[0].items).toHaveLength(3);
    expect(res.returnedItems).toEqual(['soul_lantern']);
    expect(res.upgradedEvents.map((e) => e.newStar)).toEqual([2, 3]);
  });

  it('defers board merges during combat when allowBoardUnits is false', () => {
    const units: OwnedUnit[] = [
      makeUnit('u1', 'satyr', 1, { type: 'board', row: 4, col: 1 }),
      makeUnit('u2', 'satyr', 1, { type: 'bench', index: 0 }),
      makeUnit('u3', 'satyr', 1, { type: 'bench', index: 1 }),
    ];

    const combatRes = tryApplyUpgrades(units, false);
    expect(combatRes.units).toHaveLength(3);

    const prepRes = tryApplyUpgrades(combatRes.units, true);
    expect(prepRes.units).toHaveLength(1);
    expect(prepRes.units[0].star).toBe(2);
  });

  it('detects full-bench merge eligibility', () => {
    const units: OwnedUnit[] = [
      makeUnit('u1', 'kodama', 1, { type: 'bench', index: 0 }),
      makeUnit('u2', 'kodama', 1, { type: 'board', row: 5, col: 0 }),
    ];
    expect(canCompleteMergeOnBuy(units, 'kodama', true)).toBe(true);
    expect(canCompleteMergeOnBuy(units, 'kodama', false)).toBe(false);
    expect(canCompleteMergeOnBuy(units, 'satyr', true)).toBe(false);
  });
});
