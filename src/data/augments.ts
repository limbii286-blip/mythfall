import { AugmentDef, AugmentId } from './types';

export const AUGMENT_DEFS: Record<AugmentId, AugmentDef> = {
  golden_fleece: {
    id: 'golden_fleece',
    name: 'Golden Fleece',
    category: 'Economy',
    icon: '🪙',
    description: 'Gain +12 Gold immediately to accelerate your economy or level up early.',
  },
  merchants_favor: {
    id: 'merchants_favor',
    name: "Merchant's Favor",
    category: 'Economy',
    icon: '⚖️',
    description: 'Shop rerolls cost 1 Gold instead of 2 Gold for the rest of the match.',
  },
  scroll_of_wisdom: {
    id: 'scroll_of_wisdom',
    name: 'Scroll of Wisdom',
    category: 'Economy',
    icon: '📜',
    description: 'Gain +8 XP and +4 Gold immediately.',
  },
  crown_of_command: {
    id: 'crown_of_command',
    name: 'Crown of Command',
    category: 'Team',
    icon: '👑',
    description: 'Permanently increase your Maximum Team Size by +1.',
  },
  titans_vigor: {
    id: 'titans_vigor',
    name: "Titan's Vigor",
    category: 'Combat',
    icon: '🏛️',
    description: 'All allied units gain +180 Max Health and +15 Armor.',
  },
  celestial_haste: {
    id: 'celestial_haste',
    name: 'Celestial Haste',
    category: 'Combat',
    icon: '💨',
    description: 'All allied units gain +20% Attack Speed.',
  },
  arcane_reservoir: {
    id: 'arcane_reservoir',
    name: 'Arcane Reservoir',
    category: 'Combat',
    icon: '🔮',
    description: 'All allied units start combat with +25 Mana and gain +20 Ability Power.',
  },
  divine_vanguard: {
    id: 'divine_vanguard',
    name: 'Divine Vanguard',
    category: 'Combat',
    icon: '🛡️',
    description: 'Allies placed in your front 2 rows start combat with a 260 HP Shield.',
  },
  sacred_armory: {
    id: 'sacred_armory',
    name: 'Sacred Armory',
    category: 'Relics',
    icon: '⚒️',
    description: 'Immediately forge and receive 2 random Mythic Relics.',
  },
  pantheon_unity: {
    id: 'pantheon_unity',
    name: 'Pantheon Unity',
    category: 'Synergy',
    icon: '🌟',
    description: 'Each active trait grants your entire team +6% Attack Damage and +8 Ability Power.',
  },
  blood_of_heroes: {
    id: 'blood_of_heroes',
    name: 'Blood of Heroes',
    category: 'Combat',
    icon: '🩸',
    description: 'All allied units gain +18% Omnivamp, healing from attacks and abilities.',
  },
  olympian_blessing: {
    id: 'olympian_blessing',
    name: 'Olympian Blessing',
    category: 'Team',
    icon: '🕊️',
    description: 'Restore +20 Player Health (up to 100) and gain +6 Gold.',
  },
};

export const ALL_AUGMENT_IDS = Object.keys(AUGMENT_DEFS) as AugmentId[];
