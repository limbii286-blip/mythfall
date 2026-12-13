import { RoundDef } from './types';

export const ROUNDS: RoundDef[] = [
  {
    roundNumber: 1,
    name: 'Awakened Sentinels',
    subtitle: 'Wandering spirits test your first summons.',
    hasAugment: true,
    itemRewardCount: 1,
    baseGoldReward: 5,
    playerDamageOnLoss: 8,
    enemyUnits: [
      { unitId: 'satyr', star: 1, row: 2, col: 2 },
      { unitId: 'kodama', star: 1, row: 0, col: 3 },
    ],
  },
  {
    roundNumber: 2,
    name: 'Dune & Gale',
    subtitle: 'Desert carapaces guard swift sky-talons.',
    hasAugment: false,
    hasArmory: true,
    itemRewardCount: 1,
    baseGoldReward: 6,
    playerDamageOnLoss: 10,
    enemyUnits: [
      { unitId: 'scarab', star: 1, row: 2, col: 1 },
      { unitId: 'scarab', star: 1, row: 2, col: 4 },
      { unitId: 'harpy', star: 1, row: 0, col: 2 },
    ],
  },
  {
    roundNumber: 3,
    name: 'Frostbound Raiders',
    subtitle: 'Nordic warriors march behind a shield wall.',
    hasAugment: false,
    itemRewardCount: 0,
    baseGoldReward: 6,
    playerDamageOnLoss: 12,
    enemyUnits: [
      { unitId: 'draugr', star: 2, row: 2, col: 2 },
      { unitId: 'valkyrie', star: 1, row: 2, col: 3 },
      { unitId: 'centaur', star: 1, row: 0, col: 1 },
      { unitId: 'kitsune', star: 1, row: 0, col: 4 },
    ],
  },
  {
    roundNumber: 4,
    name: 'Twilight Prowl',
    subtitle: 'Flanking spirits and solar casters converge.',
    hasAugment: true,
    itemRewardCount: 1,
    baseGoldReward: 7,
    playerDamageOnLoss: 14,
    enemyUnits: [
      { unitId: 'fenrir', star: 1, row: 2, col: 2, items: ['aegis_plate'] },
      { unitId: 'bastet', star: 2, row: 1, col: 0 },
      { unitId: 'anubis', star: 1, row: 0, col: 3 },
      { unitId: 'centaur', star: 1, row: 0, col: 5 },
    ],
  },
  {
    roundNumber: 5,
    name: 'Aegis Phalanx',
    subtitle: 'Athena commands an armored Olympian formation.',
    hasAugment: false,
    hasArmory: true,
    itemRewardCount: 0,
    baseGoldReward: 7,
    playerDamageOnLoss: 16,
    enemyUnits: [
      { unitId: 'athena', star: 2, row: 2, col: 2, items: ['aegis_plate'] },
      { unitId: 'draugr', star: 2, row: 2, col: 4 },
      { unitId: 'harpy', star: 2, row: 0, col: 1, items: ['zephyr_bow'] },
      { unitId: 'centaur', star: 2, row: 0, col: 4 },
      { unitId: 'kodama', star: 2, row: 1, col: 2 },
    ],
  },
  {
    roundNumber: 6,
    name: 'Tempest & Sun',
    subtitle: 'High gods of storm and radiance enter the arena.',
    hasAugment: true,
    itemRewardCount: 1,
    baseGoldReward: 8,
    playerDamageOnLoss: 18,
    enemyUnits: [
      { unitId: 'thor', star: 1, row: 2, col: 2, items: ['storm_crown'] },
      { unitId: 'tengu', star: 2, row: 2, col: 4, items: ['sunforge_blade'] },
      { unitId: 'amaterasu', star: 1, row: 0, col: 1, items: ['astral_tome'] },
      { unitId: 'ra', star: 1, row: 0, col: 4 },
      { unitId: 'athena', star: 1, row: 2, col: 1 },
    ],
  },
  {
    roundNumber: 7,
    name: 'Eightfold Calamity',
    subtitle: 'Orochi awakens with its primordial brood.',
    hasAugment: false,
    itemRewardCount: 1,
    baseGoldReward: 9,
    playerDamageOnLoss: 20,
    enemyUnits: [
      { unitId: 'orochi', star: 1, row: 2, col: 2, items: ['ambrosia_chalice', 'aegis_plate'] },
      { unitId: 'fenrir', star: 2, row: 2, col: 4, items: ['frost_fang'] },
      { unitId: 'anubis', star: 2, row: 0, col: 1, items: ['soul_lantern'] },
      { unitId: 'kitsune', star: 2, row: 0, col: 3 },
      { unitId: 'amaterasu', star: 1, row: 0, col: 5 },
      { unitId: 'valkyrie', star: 2, row: 1, col: 0 },
    ],
  },
  {
    roundNumber: 8,
    name: 'Celestial Convergence',
    subtitle: 'Final Trial: The Supreme Pantheon.',
    hasAugment: false,
    itemRewardCount: 0,
    baseGoldReward: 10,
    playerDamageOnLoss: 25,
    enemyUnits: [
      { unitId: 'thor', star: 2, row: 2, col: 1, items: ['aegis_plate', 'storm_crown'] },
      { unitId: 'orochi', star: 1, row: 2, col: 3, items: ['ambrosia_chalice'] },
      { unitId: 'athena', star: 2, row: 2, col: 5 },
      { unitId: 'zeus', star: 2, row: 0, col: 2, items: ['astral_tome', 'zephyr_bow'] },
      { unitId: 'ra', star: 2, row: 0, col: 4, items: ['sunforge_blade'] },
      { unitId: 'amaterasu', star: 2, row: 0, col: 0, items: ['soul_lantern'] },
    ],
  },
];

export function getRoundDef(roundNumber: number): RoundDef {
  if (roundNumber <= ROUNDS.length) {
    return ROUNDS[Math.max(0, roundNumber - 1)];
  }
  // Endless Pantheon scaling beyond Round 8
  const base = ROUNDS[(roundNumber - 1) % ROUNDS.length];
  const tier = Math.floor((roundNumber - 1) / ROUNDS.length);
  return {
    roundNumber,
    name: `Endless Pantheon ${roundNumber}`,
    subtitle: 'Mythic titans return with heightened cosmic power.',
    hasAugment: roundNumber % 3 === 1,
    hasArmory: roundNumber % 3 === 2,
    itemRewardCount: 1,
    baseGoldReward: 10 + tier * 2,
    playerDamageOnLoss: 20 + tier * 5,
    enemyUnits: base.enemyUnits.map((e) => ({
      ...e,
      star: Math.min(3, e.star + tier) as 1 | 2 | 3,
    })),
  };
}
