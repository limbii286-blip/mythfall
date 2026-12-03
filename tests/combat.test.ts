import { describe, expect, it } from 'vitest';
import { OwnedUnit, RoundEnemySpec } from '../src/data/types';
import { CombatSimulator } from '../src/engine/combat';
import { createSeededRng } from '../src/engine/rng';

describe('Combat Simulator', () => {
  it('runs combat to a deterministic conclusion without stalemates', () => {
    const playerUnits: OwnedUnit[] = [
      { instanceId: 'p1', unitId: 'thor', star: 2, slot: { type: 'board', row: 3, col: 2 }, items: ['storm_crown'] },
      { instanceId: 'p2', unitId: 'zeus', star: 1, slot: { type: 'board', row: 5, col: 1 }, items: ['astral_tome'] },
      { instanceId: 'p3', unitId: 'kodama', star: 1, slot: { type: 'board', row: 5, col: 4 }, items: [] },
    ];
    const enemies: RoundEnemySpec[] = [
      { unitId: 'draugr', star: 1, row: 2, col: 2 },
      { unitId: 'satyr', star: 1, row: 2, col: 3 },
    ];

    const sim = new CombatSimulator(playerUnits, enemies, ['celestial_haste'], createSeededRng(42));
    let steps = 0;
    while (sim.status === 'RUNNING' && steps < 3000) {
      sim.step(0.05);
      steps++;
    }

    expect(sim.status).toBe('PLAYER_WIN');
    expect(sim.result).not.toBeNull();
    expect(sim.result!.survivingPlayerCount).toBeGreaterThan(0);
  });

  it('supports Orochi summoning a Serpent Spawn onto the board', () => {
    const playerUnits: OwnedUnit[] = [
      { instanceId: 'o1', unitId: 'orochi', star: 1, slot: { type: 'board', row: 3, col: 2 }, items: ['soul_lantern', 'astral_tome'] },
    ];
    const enemies: RoundEnemySpec[] = [
      { unitId: 'draugr', star: 3, row: 2, col: 2, items: ['aegis_plate'] },
    ];

    const sim = new CombatSimulator(playerUnits, enemies, ['arcane_reservoir'], createSeededRng(7));
    let summoned = false;
    for (let i = 0; i < 400 && sim.status === 'RUNNING'; i++) {
      sim.step(0.05);
      const events = sim.drainEvents();
      if (events.some((e) => e.type === 'summon')) {
        summoned = true;
        break;
      }
    }

    expect(summoned).toBe(true);
    expect(sim.units.some((u) => u.unitId === 'serpent_spawn' && u.team === 'player')).toBe(true);
  });
});
