import { BaseComponentId, CompletedItemId, ItemDef, ItemId } from './types';

export const BASE_COMPONENT_IDS: BaseComponentId[] = [
  'blade_shard',
  'aegis_iron',
  'zephyr_feather',
  'astral_crystal',
];

export const ITEM_DEFS: Record<ItemId, ItemDef> = {
  // === 4 BASE COMPONENTS ===
  blade_shard: {
    id: 'blade_shard',
    name: 'Sunblade Shard',
    icon: '⚔️',
    color: '#fb923c',
    tier: 'component',
    shortTag: '+12 AD',
    description: 'Component: +12 Attack Damage. Combine with another component on a unit to forge a Legendary Relic.',
    bonuses: { ad: 12 },
  },
  aegis_iron: {
    id: 'aegis_iron',
    name: 'Aegis Iron',
    icon: '🔩',
    color: '#94a3b8',
    tier: 'component',
    shortTag: '+18 ARM, +100 HP',
    description: 'Component: +18 Armor and +100 Max Health. Combine with another component to forge a Legendary Relic.',
    bonuses: { armor: 18, hp: 100 },
  },
  zephyr_feather: {
    id: 'zephyr_feather',
    name: 'Zephyr Feather',
    icon: '🪶',
    color: '#4ade80',
    tier: 'component',
    shortTag: '+18% AS',
    description: 'Component: +18% Attack Speed. Combine with another component to forge a Legendary Relic.',
    bonuses: { attackSpeedPct: 18 },
  },
  astral_crystal: {
    id: 'astral_crystal',
    name: 'Astral Crystal',
    icon: '💎',
    color: '#c084fc',
    tier: 'component',
    shortTag: '+18 AP, +15 Mana',
    description: 'Component: +18 Ability Power and +15 Starting Mana. Combine with another component to forge a Legendary Relic.',
    bonuses: { ap: 18, startMana: 15 },
  },

  // === 10 COMPLETED LEGENDARY RELICS ===
  sunforge_blade: {
    id: 'sunforge_blade',
    name: 'Sunforge Blade',
    icon: '🗡️',
    color: '#f97316',
    tier: 'completed',
    shortTag: '+28 AD',
    description: '+28 Attack Damage. Attacks deal +12 bonus true damage to targets above 50% HP.',
    bonuses: { ad: 28 },
    passiveName: 'Solar Edge',
    passiveDesc: 'Deals +12 bonus true damage vs enemies above 50% HP.',
  },
  aegis_plate: {
    id: 'aegis_plate',
    name: 'Aegis Plate',
    icon: '🛡️',
    color: '#64748b',
    tier: 'completed',
    shortTag: '+40 ARM, +220 HP',
    description: '+40 Armor and +220 Max Health.',
    bonuses: { armor: 40, hp: 220 },
  },
  zephyr_bow: {
    id: 'zephyr_bow',
    name: 'Zephyr Bow',
    icon: '🏹',
    color: '#22c55e',
    tier: 'completed',
    shortTag: '+38% AS',
    description: '+38% Attack Speed.',
    bonuses: { attackSpeedPct: 38 },
  },
  astral_tome: {
    id: 'astral_tome',
    name: 'Astral Tome',
    icon: '📖',
    color: '#a855f7',
    tier: 'completed',
    shortTag: '+38 AP, +25 Mana',
    description: '+38 Ability Power and +25 Starting Mana.',
    bonuses: { ap: 38, startMana: 25 },
  },
  ambrosia_chalice: {
    id: 'ambrosia_chalice',
    name: 'Ambrosia Chalice',
    icon: '🍷',
    color: '#e11d48',
    tier: 'completed',
    shortTag: '+25% Vamp, +150 HP',
    description: '+150 Max Health and +25% Omnivamp (heals from attacks and abilities).',
    bonuses: { hp: 150, omnivampPct: 25 },
  },
  storm_crown: {
    id: 'storm_crown',
    name: 'Storm Crown',
    icon: '👑',
    color: '#38bdf8',
    tier: 'completed',
    shortTag: '+22 AP, +18% AS',
    description: '+22 Ability Power, +18% Attack Speed. Casting grants a 120 HP shield.',
    bonuses: { ap: 22, attackSpeedPct: 18 },
    passiveName: 'Tempest Ward',
    passiveDesc: 'Casting an ability grants a 120 HP shield.',
  },
  frost_fang: {
    id: 'frost_fang',
    name: 'Frostbite Fang',
    icon: '🧊',
    color: '#06b6d4',
    tier: 'completed',
    shortTag: '+18 AD, +22 ARM',
    description: '+18 Attack Damage, +22 Armor. Attacks chill enemies (-20% Attack Speed for 2s).',
    bonuses: { ad: 18, armor: 22 },
    passiveName: 'Rime Chill',
    passiveDesc: 'Basic attacks slow target Attack Speed by 20% for 2s.',
  },
  soul_lantern: {
    id: 'soul_lantern',
    name: 'Soul Lantern',
    icon: '🏮',
    color: '#eab308',
    tier: 'completed',
    shortTag: '+30 Mana, +4/s',
    description: '+30 Starting Mana, +15 Ability Power, and +4 Mana regeneration per second.',
    bonuses: { startMana: 30, ap: 15, manaPerSec: 4 },
  },
  titans_resolve: {
    id: 'titans_resolve',
    name: "Titan's Resolve",
    icon: '🔱',
    color: '#f59e0b',
    tier: 'completed',
    shortTag: '+20 ARM, +15% AS',
    description: '+20 Armor, +15% Attack Speed. Gains +2 AD and +2 AP per attack or hit taken (max 25 stacks).',
    bonuses: { armor: 20, attackSpeedPct: 15 },
    passiveName: 'Colossus Might',
    passiveDesc: 'Stacks +2 AD & +2 AP on attacks and hits taken (up to 25).',
  },
  olympian_aegis: {
    id: 'olympian_aegis',
    name: 'Pantheon Crown',
    icon: '🌞',
    color: '#fde047',
    tier: 'completed',
    shortTag: '+250 HP, +25 AP',
    description: '+250 Max Health, +25 Ability Power, and +20 Armor.',
    bonuses: { hp: 250, ap: 25, armor: 20 },
  },
};

export const COMPLETED_ITEM_IDS: CompletedItemId[] = [
  'sunforge_blade',
  'aegis_plate',
  'zephyr_bow',
  'astral_tome',
  'ambrosia_chalice',
  'storm_crown',
  'frost_fang',
  'soul_lantern',
  'titans_resolve',
  'olympian_aegis',
];

export const ALL_ITEM_IDS = Object.keys(ITEM_DEFS) as ItemId[];

/**
 * Symmetric 4x4 combination table mapping sorted component pairs to a Completed Relic.
 */
export const ITEM_RECIPES: Record<string, CompletedItemId> = {
  'blade_shard+blade_shard': 'sunforge_blade',
  'aegis_iron+blade_shard': 'frost_fang',
  'blade_shard+zephyr_feather': 'ambrosia_chalice',
  'astral_crystal+blade_shard': 'soul_lantern',
  'aegis_iron+aegis_iron': 'aegis_plate',
  'aegis_iron+zephyr_feather': 'titans_resolve',
  'aegis_iron+astral_crystal': 'olympian_aegis',
  'zephyr_feather+zephyr_feather': 'zephyr_bow',
  'astral_crystal+zephyr_feather': 'storm_crown',
  'astral_crystal+astral_crystal': 'astral_tome',
};

export function isBaseComponent(id: ItemId): id is BaseComponentId {
  return ITEM_DEFS[id]?.tier === 'component';
}

export function combineComponents(a: ItemId, b: ItemId): CompletedItemId | null {
  if (!isBaseComponent(a) || !isBaseComponent(b)) return null;
  const key = [a, b].sort().join('+');
  return ITEM_RECIPES[key] ?? null;
}
