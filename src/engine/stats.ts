import { STAR_STAT_MULTIPLIERS } from '../data/economy';
import { ITEM_DEFS } from '../data/items';
import { ActiveTraitInfo, AugmentId, ComputedUnitStats, ItemId } from '../data/types';
import { UNIT_DEFS } from '../data/units';
import { getTraitTier } from './traits';

export interface StatInput {
  unitId: string;
  star: 1 | 2 | 3;
  items: ItemId[];
  activeTraits: ActiveTraitInfo[];
  augments: AugmentId[];
  isFrontline: boolean;
}

export function computeUnitStats(input: StatInput): ComputedUnitStats {
  const def = UNIT_DEFS[input.unitId];
  const starMult = STAR_STAT_MULTIPLIERS[input.star];

  let maxHp = Math.round(def.baseHp * starMult.hp);
  let ad = Math.round(def.baseAd * starMult.ad);
  let ap = Math.round((starMult.ability - 1) * 40); // Star scaling grants natural AP bump
  let attackSpeedBonusPct = 0;
  let armor = def.baseArmor;
  let range = def.range;
  let startMana = def.startMana;
  const maxMana = def.maxMana;
  let omnivamp = 0;
  let startShield = 0;
  let manaPerSec = 0;
  let hpRegenPctPerSec = 0;
  let healShieldBonus = 0;

  // 1. Item bonuses
  for (const itemId of input.items) {
    const item = ITEM_DEFS[itemId];
    if (!item) continue;
    if (item.bonuses.hp) maxHp += item.bonuses.hp;
    if (item.bonuses.ad) ad += item.bonuses.ad;
    if (item.bonuses.ap) ap += item.bonuses.ap;
    if (item.bonuses.attackSpeedPct) attackSpeedBonusPct += item.bonuses.attackSpeedPct;
    if (item.bonuses.armor) armor += item.bonuses.armor;
    if (item.bonuses.startMana) startMana += item.bonuses.startMana;
    if (item.bonuses.omnivampPct) omnivamp += item.bonuses.omnivampPct / 100;
    if (item.bonuses.manaPerSec) manaPerSec += item.bonuses.manaPerSec;
  }

  // 2. Mythology trait bonuses
  const greekTier = getTraitTier(input.activeTraits, 'greek');
  if (greekTier > 0 && def.mythology === 'greek') {
    ap += greekTier === 1 ? 20 : 45;
    startMana += greekTier === 1 ? 20 : 40;
  }

  const norseTier = getTraitTier(input.activeTraits, 'norse');
  if (norseTier > 0 && def.mythology === 'norse') {
    maxHp += norseTier === 1 ? 180 : 420;
    hpRegenPctPerSec += norseTier === 1 ? 0.02 : 0.04;
  }

  // 3. Role trait bonuses
  const vanguardTier = getTraitTier(input.activeTraits, 'vanguard');
  if (vanguardTier > 0 && def.roles.includes('vanguard')) {
    armor += vanguardTier === 1 ? 30 : 70;
    startShield += vanguardTier === 1 ? 160 : 350;
  }

  const arcanistTier = getTraitTier(input.activeTraits, 'arcanist');
  if (arcanistTier > 0) {
    const baseTeamAp = arcanistTier === 1 ? 15 : 30;
    ap += def.roles.includes('arcanist') ? baseTeamAp * 2 : baseTeamAp;
  }

  const marksmanTier = getTraitTier(input.activeTraits, 'marksman');
  if (marksmanTier > 0 && def.roles.includes('marksman')) {
    const adMult = marksmanTier === 1 ? 0.2 : 0.45;
    ad = Math.round(ad * (1 + adMult));
    if (marksmanTier === 2) range += 1;
  }

  const mysticTier = getTraitTier(input.activeTraits, 'mystic');
  if (mysticTier > 0) {
    armor += mysticTier === 1 ? 20 : 40;
    healShieldBonus += mysticTier === 1 ? 0.25 : 0.5;
  }

  // 4. Augment bonuses
  if (input.augments.includes('titans_vigor')) {
    maxHp += 180;
    armor += 15;
  }
  if (input.augments.includes('celestial_haste')) {
    attackSpeedBonusPct += 20;
  }
  if (input.augments.includes('arcane_reservoir')) {
    startMana += 25;
    ap += 20;
  }
  if (input.augments.includes('divine_vanguard') && input.isFrontline) {
    startShield += 260;
  }
  if (input.augments.includes('blood_of_heroes')) {
    omnivamp += 0.18;
  }
  if (input.augments.includes('pantheon_unity')) {
    const activeCount = input.activeTraits.filter((t) => t.activeTier > 0).length;
    if (activeCount > 0) {
      ad = Math.round(ad * (1 + 0.06 * activeCount));
      ap += 8 * activeCount;
    }
  }

  const attackSpeed = Number((def.baseAs * (1 + attackSpeedBonusPct / 100)).toFixed(2));
  startMana = Math.min(maxMana, startMana);

  return {
    maxHp,
    ad,
    ap,
    attackSpeed,
    armor,
    range,
    startMana,
    maxMana,
    omnivamp,
    startShield,
    manaPerSec,
    hpRegenPctPerSec,
    healShieldBonus,
  };
}
