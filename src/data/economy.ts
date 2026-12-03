export const MAX_LEVEL = 7;
export const MIN_LEVEL = 3;

// XP required to advance FROM level -> level+1
export const XP_TO_NEXT_LEVEL: Record<number, number> = {
  3: 4,
  4: 8,
  5: 12,
  6: 16,
  7: 0,
};

// Shop tier odds [Cost 1, Cost 2, Cost 3, Cost 4, Cost 5] (sum = 100)
export const SHOP_ODDS_BY_LEVEL: Record<number, [number, number, number, number, number]> = {
  3: [65, 25, 10, 0, 0],
  4: [45, 32, 18, 5, 0],
  5: [30, 32, 24, 11, 3],
  6: [20, 26, 28, 18, 8],
  7: [15, 20, 28, 23, 14],
};

export const STAR_STAT_MULTIPLIERS: Record<1 | 2 | 3, { hp: number; ad: number; ability: number }> = {
  1: { hp: 1.0, ad: 1.0, ability: 1.0 },
  2: { hp: 1.75, ad: 1.65, ability: 1.5 },
  3: { hp: 2.8, ad: 2.5, ability: 2.2 },
};

export const XP_COST_GOLD = 4;
export const XP_GAIN_AMOUNT = 4;
export const DEFAULT_REROLL_COST = 2;

export function calculateInterest(gold: number): number {
  return Math.min(5, Math.floor(Math.max(0, gold) / 10));
}

export function calculateStreakBonus(winStreak: number, lossStreak: number): number {
  const streak = Math.max(winStreak, lossStreak);
  if (streak >= 5) return 3;
  if (streak >= 3) return 2;
  if (streak >= 2) return 1;
  return 0;
}

export function calculateSellValue(cost: number, star: 1 | 2 | 3): number {
  if (star === 1) return cost;
  if (star === 2) return Math.max(cost, cost * 3 - 1);
  return Math.max(cost, cost * 9 - 2);
}
