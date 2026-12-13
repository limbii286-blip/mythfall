import { describe, expect, it } from 'vitest';
import { combineComponents } from '../src/data/items';
import { GameManager } from '../src/engine/gameManager';
import { createSeededRng } from '../src/engine/rng';

describe('GameManager Core Loop & TFT Mechanics', () => {
  it('completes augment -> buy -> deploy -> equip -> combat -> round advance', () => {
    const gm = new GameManager(createSeededRng(123));
    expect(gm.getState().phase).toBe('AUGMENT');
    expect(gm.getState().pendingAugmentChoices).toHaveLength(3);

    const augId = gm.getState().pendingAugmentChoices[0];
    expect(gm.selectAugment(augId).ok).toBe(true);
    expect(gm.getState().phase).toBe('PREP');

    const buyRes = gm.buyUnit(0);
    expect(buyRes.ok).toBe(true);
    expect(gm.getState().units.length).toBe(1);
    const unitId = gm.getState().units[0].instanceId;

    expect(gm.moveUnit(unitId, { type: 'board', row: 4, col: 2 }).ok).toBe(true);
    expect(gm.getDeployedUnits()).toHaveLength(1);
    expect(gm.moveUnit(unitId, { type: 'board', row: 1, col: 2 }).ok).toBe(false);

    const starterItem = gm.getState().itemInventory[0];
    if (starterItem) {
      expect(gm.equipItem(starterItem, unitId).ok).toBe(true);
      expect(gm.getState().units[0].items).toHaveLength(1);
      expect(gm.unequipItem(unitId, 0).ok).toBe(true);
      expect(gm.getState().units[0].items).toHaveLength(0);
    }

    expect(gm.startCombat().ok).toBe(true);
    expect(gm.getState().phase).toBe('COMBAT');

    for (let i = 0; i < 2000 && gm.getState().phase === 'COMBAT'; i++) {
      gm.tick(0.05);
    }

    expect(['ROUND_END', 'DEFEAT', 'VICTORY']).toContain(gm.getState().phase);
    expect(gm.getState().roundHistory).toHaveLength(1);

    if (gm.getState().phase === 'ROUND_END') {
      gm.tick(2.5);
      expect(gm.getState().round).toBe(2);
      expect(gm.getState().phase).toBe('PREP');
    }
  });

  it('auto-combines two base components into a legendary relic', () => {
    expect(combineComponents('blade_shard', 'zephyr_feather')).toBe('ambrosia_chalice');
    expect(combineComponents('zephyr_feather', 'blade_shard')).toBe('ambrosia_chalice');
    expect(combineComponents('aegis_iron', 'astral_crystal')).toBe('olympian_aegis');
    expect(combineComponents('sunforge_blade', 'blade_shard')).toBeNull();

    const gm = new GameManager(createSeededRng(42));
    gm.selectAugment(gm.getState().pendingAugmentChoices[0]);
    gm.buyUnit(0);
    const unitId = gm.getState().units[0].instanceId;

    // Give unit two known base components via internal state or starter + armory
    const comp1 = gm.getState().itemInventory[0];
    expect(gm.equipItem(comp1, unitId).ok).toBe(true);
    // Add another component via Sacred Armory or test if inventory has one
    if (gm.getState().itemInventory.length > 0) {
      const comp2 = gm.getState().itemInventory[0];
      const res = gm.equipItem(comp2, unitId);
      expect(res.ok).toBe(true);
      expect(res.upgraded).toBe(true);
      expect(gm.getState().units[0].items).toHaveLength(1);
    }
  });

  it('preserves shop offers when shopLocked is enabled', () => {
    const gm = new GameManager(createSeededRng(77));
    gm.selectAugment(gm.getState().pendingAugmentChoices[0]);
    const initialOffers = gm.getState().shop.map((s) => s.unitId);

    gm.toggleShopLock();
    expect(gm.getState().shopLocked).toBe(true);

    gm.buyUnit(0);
    gm.startCombat();
    for (let i = 0; i < 2000 && gm.getState().phase === 'COMBAT'; i++) {
      gm.tick(0.05);
    }
    if (gm.getState().phase === 'ROUND_END') {
      gm.tick(2.5);
      expect(gm.getState().shop.map((s) => s.unitId)).toEqual(initialOffers);
      expect(gm.getState().shopLocked).toBe(false);
    }
  });
});
