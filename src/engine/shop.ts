import { SHOP_ODDS_BY_LEVEL, calculateSellValue } from '../data/economy';
import { OwnedUnit, ShopOffer } from '../data/types';
import { UNIT_DEFS, UNITS_BY_COST } from '../data/units';
import { RngFn, defaultRng, pickRandom } from './rng';

export function rollShop(level: number, rng: RngFn = defaultRng): ShopOffer[] {
  const clampedLevel = Math.min(7, Math.max(3, level));
  const odds = SHOP_ODDS_BY_LEVEL[clampedLevel];
  const offers: ShopOffer[] = [];

  for (let i = 0; i < 5; i++) {
    const roll = rng() * 100;
    let cumulative = 0;
    let chosenCost: 1 | 2 | 3 | 4 | 5 = 1;
    for (let c = 0; c < odds.length; c++) {
      cumulative += odds[c];
      if (roll < cumulative) {
        chosenCost = (c + 1) as 1 | 2 | 3 | 4 | 5;
        break;
      }
    }

    const pool = UNITS_BY_COST[chosenCost];
    const unit = pickRandom(pool, rng);
    offers.push({
      slotIndex: i,
      unitId: unit.id,
      sold: false,
    });
  }

  return offers;
}

export function getUnitSellValue(unit: OwnedUnit): number {
  const def = UNIT_DEFS[unit.unitId];
  if (!def) return 1;
  return calculateSellValue(def.cost, unit.star);
}

export function getOwnedCopyInfo(
  units: OwnedUnit[],
  unitId: string
): { star1Count: number; star2Count: number; readyToMerge: boolean } {
  let star1Count = 0;
  let star2Count = 0;
  for (const u of units) {
    if (u.unitId !== unitId) continue;
    if (u.star === 1) star1Count++;
    else if (u.star === 2) star2Count++;
  }
  return {
    star1Count,
    star2Count,
    readyToMerge: star1Count >= 2,
  };
}
