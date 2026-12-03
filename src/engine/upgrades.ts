import { ItemId, MAX_ITEMS_PER_UNIT, OwnedUnit } from '../data/types';

export interface UpgradeEvent {
  unitId: string;
  newStar: 2 | 3;
  instanceId: string;
}

export interface UpgradeResult {
  units: OwnedUnit[];
  returnedItems: ItemId[];
  upgradedEvents: UpgradeEvent[];
}

/**
 * Checks for 3-of-a-kind merges (★1 -> ★2 -> ★3).
 * When allowBoardUnits is false (during COMBAT), only bench units are eligible to merge;
 * board merges happen automatically as soon as Prep resumes.
 */
export function tryApplyUpgrades(
  initialUnits: OwnedUnit[],
  allowBoardUnits: boolean
): UpgradeResult {
  let units = initialUnits.map((u) => ({ ...u, items: [...u.items] }));
  const returnedItems: ItemId[] = [];
  const upgradedEvents: UpgradeEvent[] = [];

  let merged = true;
  while (merged) {
    merged = false;
    const groups = new Map<string, OwnedUnit[]>();

    for (const u of units) {
      if (u.star >= 3) continue;
      if (!allowBoardUnits && u.slot.type === 'board') continue;
      const key = `${u.unitId}::${u.star}`;
      const list = groups.get(key) ?? [];
      list.push(u);
      groups.set(key, list);
    }

    for (const [, group] of groups.entries()) {
      if (group.length < 3) continue;

      // Prefer a unit already on the board as the anchor
      const sorted = [...group].sort((a, b) => {
        if (a.slot.type === b.slot.type) return 0;
        return a.slot.type === 'board' ? -1 : 1;
      });

      const anchor = sorted[0];
      const consumed1 = sorted[1];
      const consumed2 = sorted[2];
      const consumedIds = new Set([consumed1.instanceId, consumed2.instanceId]);

      // Merge items up to MAX_ITEMS_PER_UNIT, returning overflow to inventory
      const combinedItems: ItemId[] = [...anchor.items, ...consumed1.items, ...consumed2.items];
      const keptItems = combinedItems.slice(0, MAX_ITEMS_PER_UNIT);
      const overflow = combinedItems.slice(MAX_ITEMS_PER_UNIT);
      returnedItems.push(...overflow);

      const newStar = (anchor.star + 1) as 2 | 3;

      units = units
        .filter((u) => !consumedIds.has(u.instanceId))
        .map((u) =>
          u.instanceId === anchor.instanceId
            ? { ...u, star: newStar, items: keptItems }
            : u
        );

      upgradedEvents.push({
        unitId: anchor.unitId,
        newStar,
        instanceId: anchor.instanceId,
      });

      merged = true;
      break;
    }
  }

  return { units, returnedItems, upgradedEvents };
}

/**
 * Returns true if buying 1 ★1 copy of unitId will immediately trigger a merge
 * (allowing purchase even when bench is full).
 */
export function canCompleteMergeOnBuy(
  units: OwnedUnit[],
  unitId: string,
  allowBoardUnits: boolean
): boolean {
  const star1Count = units.filter(
    (u) => u.unitId === unitId && u.star === 1 && (allowBoardUnits || u.slot.type === 'bench')
  ).length;
  return star1Count >= 2;
}
