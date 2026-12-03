import { describe, expect, it } from 'vitest';
import { GameManager } from '../src/engine/gameManager';
import { createSeededRng } from '../src/engine/rng';

describe('GameManager Core Loop', () => {
  it('completes augment -> buy -> deploy -> equip -> combat -> round advance', () => {
    const gm = new GameManager(createSeededRng(123));
    expect(gm.getState().phase).toBe('AUGMENT');
    expect(gm.getState().pendingAugmentChoices).toHaveLength(3);

    // 1. Select first augment
    const augId = gm.getState().pendingAugmentChoices[0];
    expect(gm.selectAugment(augId).ok).toBe(true);
    expect(gm.getState().phase).toBe('PREP');

    // 2. Buy a unit from shop
    const buyRes = gm.buyUnit(0);
    expect(buyRes.ok).toBe(true);
    expect(gm.getState().units.length).toBe(1);
    const unitId = gm.getState().units[0].instanceId;

    // 3. Deploy to player half (row 4, col 2)
    expect(gm.moveUnit(unitId, { type: 'board', row: 4, col: 2 }).ok).toBe(true);
    expect(gm.getDeployedUnits()).toHaveLength(1);

    // Reject placing on enemy half (row 1)
    expect(gm.moveUnit(unitId, { type: 'board', row: 1, col: 2 }).ok).toBe(false);

    // 4. Equip starter relic & unequip it
    const starterItem = gm.getState().itemInventory[0];
    if (starterItem) {
      expect(gm.equipItem(starterItem, unitId).ok).toBe(true);
      expect(gm.getState().units[0].items).toHaveLength(1);
      expect(gm.unequipItem(unitId, 0).ok).toBe(true);
      expect(gm.getState().units[0].items).toHaveLength(0);
    }

    // 5. Start combat and step to completion
    expect(gm.startCombat().ok).toBe(true);
    expect(gm.getState().phase).toBe('COMBAT');

    for (let i = 0; i < 2000 && gm.getState().phase === 'COMBAT'; i++) {
      gm.tick(0.05);
    }

    expect(['ROUND_END', 'DEFEAT', 'VICTORY']).toContain(gm.getState().phase);
    if (gm.getState().phase === 'ROUND_END') {
      gm.tick(2.5);
      expect(gm.getState().round).toBe(2);
      expect(gm.getState().phase).toBe('PREP');
    }
  });
});
