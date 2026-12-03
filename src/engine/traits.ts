import { TRAIT_DEFS } from '../data/traits';
import { ActiveTraitInfo, OwnedUnit, TraitId } from '../data/types';
import { UNIT_DEFS } from '../data/units';

/**
 * Computes active trait counts from units currently deployed on the board.
 * Duplicate species (same unitId) only count once toward trait thresholds.
 */
export function computeActiveTraits(boardUnits: OwnedUnit[]): ActiveTraitInfo[] {
  const uniqueUnitIds = new Set<string>();
  const traitUnitMap = new Map<TraitId, string[]>();

  for (const unit of boardUnits) {
    if (unit.slot.type !== 'board') continue;
    if (uniqueUnitIds.has(unit.unitId)) continue;
    uniqueUnitIds.add(unit.unitId);

    const def = UNIT_DEFS[unit.unitId];
    if (!def) continue;

    const unitTraits: TraitId[] = [def.mythology, ...def.roles];
    for (const tId of unitTraits) {
      const list = traitUnitMap.get(tId) ?? [];
      list.push(def.id);
      traitUnitMap.set(tId, list);
    }
  }

  const results: ActiveTraitInfo[] = [];
  for (const [traitId, unitIds] of traitUnitMap.entries()) {
    const def = TRAIT_DEFS[traitId];
    const count = unitIds.length;
    let activeTier = 0;
    for (let i = 0; i < def.thresholds.length; i++) {
      if (count >= def.thresholds[i]) {
        activeTier = i + 1;
      }
    }
    const nextThreshold =
      activeTier < def.thresholds.length ? def.thresholds[activeTier] : null;

    results.push({
      def,
      count,
      activeTier,
      nextThreshold,
      contributingUnitIds: unitIds,
    });
  }

  // Sort: active tier desc, then count desc, then kind (mythology first), then name
  results.sort((a, b) => {
    if (b.activeTier !== a.activeTier) return b.activeTier - a.activeTier;
    if (b.count !== a.count) return b.count - a.count;
    if (a.def.kind !== b.def.kind) return a.def.kind === 'mythology' ? -1 : 1;
    return a.def.name.localeCompare(b.def.name);
  });

  return results;
}

export function getTraitTier(activeTraits: ActiveTraitInfo[], traitId: TraitId): number {
  const found = activeTraits.find((t) => t.def.id === traitId);
  return found ? found.activeTier : 0;
}
