export type MythologyTraitId = 'greek' | 'norse' | 'egyptian' | 'japanese';
export type RoleTraitId = 'vanguard' | 'duelist' | 'arcanist' | 'marksman' | 'mystic';
export type TraitId = MythologyTraitId | RoleTraitId;

export type UnitIdentity =
  | 'God'
  | 'Minor God'
  | 'Hero'
  | 'Monster'
  | 'Spirit'
  | 'Creature'
  | 'Minor Being'
  | 'Legendary Creature';

export type UnitSilhouette =
  | 'satyr'
  | 'draugr'
  | 'scarab'
  | 'kodama'
  | 'harpy'
  | 'valkyrie'
  | 'kitsune'
  | 'bastet'
  | 'centaur'
  | 'fenrir'
  | 'anubis'
  | 'tengu'
  | 'athena'
  | 'thor'
  | 'amaterasu'
  | 'ra'
  | 'zeus'
  | 'orochi'
  | 'serpent_spawn';

export type GamePhase =
  | 'PREP'
  | 'AUGMENT'
  | 'ARMORY'
  | 'COMBAT'
  | 'ROUND_END'
  | 'VICTORY'
  | 'DEFEAT';

export type GameMode = 'standard' | 'endless';

export const BOARD_ROWS = 6;
export const BOARD_COLS = 6;
export const PLAYER_MIN_ROW = 3; // Rows 3..5 belong to player; Rows 0..2 belong to enemy
export const BENCH_SIZE = 7;
export const MAX_ITEMS_PER_UNIT = 3;
export const PREP_DURATION_SEC = 35;

export interface BoardPos {
  row: number;
  col: number;
}

export type SlotRef =
  | { type: 'board'; row: number; col: number }
  | { type: 'bench'; index: number };

export interface UnitVisualMeta {
  silhouette: UnitSilhouette;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  scale: number;
}

export interface UnitDef {
  id: string;
  name: string;
  title: string;
  cost: 1 | 2 | 3 | 4 | 5;
  identity: UnitIdentity;
  mythology: MythologyTraitId;
  roles: RoleTraitId[];
  combatRole: string;
  baseHp: number;
  baseAd: number;
  baseAs: number;
  baseArmor: number;
  range: number; // 1 = melee, 2-4 = ranged
  startMana: number;
  maxMana: number;
  abilityName: string;
  abilityDesc: string;
  isSummonOnly?: boolean;
  visual: UnitVisualMeta;
}

export interface TraitTier {
  count: number;
  summary: string;
}

export interface TraitDef {
  id: TraitId;
  name: string;
  kind: 'mythology' | 'role';
  icon: string;
  color: string;
  description: string;
  thresholds: number[];
  tierSummaries: string[];
}

export interface ActiveTraitInfo {
  def: TraitDef;
  count: number;
  activeTier: number; // 0 = inactive, 1 = first threshold, 2 = second threshold
  nextThreshold: number | null;
  contributingUnitIds: string[];
}

export type BaseComponentId =
  | 'blade_shard'
  | 'aegis_iron'
  | 'zephyr_feather'
  | 'astral_crystal';

export type CompletedItemId =
  | 'sunforge_blade'
  | 'aegis_plate'
  | 'zephyr_bow'
  | 'astral_tome'
  | 'ambrosia_chalice'
  | 'storm_crown'
  | 'frost_fang'
  | 'soul_lantern'
  | 'titans_resolve'
  | 'olympian_aegis';

export type ItemId = BaseComponentId | CompletedItemId;

export interface ItemDef {
  id: ItemId;
  name: string;
  icon: string;
  color: string;
  tier: 'component' | 'completed';
  shortTag: string;
  description: string;
  bonuses: {
    ad?: number;
    ap?: number;
    attackSpeedPct?: number;
    armor?: number;
    hp?: number;
    startMana?: number;
    omnivampPct?: number;
    manaPerSec?: number;
  };
  passiveName?: string;
  passiveDesc?: string;
}

export interface ArmoryChoice {
  id: string;
  title: string;
  icon: string;
  description: string;
  items: ItemId[];
  gold?: number;
  xp?: number;
}

export type AugmentCategory = 'Economy' | 'Team' | 'Combat' | 'Relics' | 'Synergy';

export type AugmentId =
  | 'golden_fleece'
  | 'merchants_favor'
  | 'scroll_of_wisdom'
  | 'crown_of_command'
  | 'titans_vigor'
  | 'celestial_haste'
  | 'arcane_reservoir'
  | 'divine_vanguard'
  | 'sacred_armory'
  | 'pantheon_unity'
  | 'blood_of_heroes'
  | 'olympian_blessing';

export interface AugmentDef {
  id: AugmentId;
  name: string;
  category: AugmentCategory;
  icon: string;
  description: string;
}

export interface OwnedUnit {
  instanceId: string;
  unitId: string;
  star: 1 | 2 | 3;
  slot: SlotRef;
  items: ItemId[];
}

export interface ShopOffer {
  slotIndex: number;
  unitId: string;
  sold: boolean;
}

export interface RoundEnemySpec {
  unitId: string;
  star: 1 | 2 | 3;
  row: number;
  col: number;
  items?: ItemId[];
}

export interface RoundDef {
  roundNumber: number;
  name: string;
  subtitle: string;
  enemyUnits: RoundEnemySpec[];
  hasAugment: boolean;
  hasArmory?: boolean;
  itemRewardCount: number;
  baseGoldReward: number;
  playerDamageOnLoss: number;
}

export interface ComputedUnitStats {
  maxHp: number;
  ad: number;
  ap: number;
  attackSpeed: number;
  armor: number;
  range: number;
  startMana: number;
  maxMana: number;
  omnivamp: number;
  startShield: number;
  manaPerSec: number;
  hpRegenPctPerSec: number;
  healShieldBonus: number;
}

export interface CombatUnitState {
  instanceId: string;
  unitId: string;
  name: string;
  team: 'player' | 'enemy';
  star: 1 | 2 | 3;
  row: number;
  col: number;
  x: number;
  z: number;
  facingYaw: number;
  hp: number;
  maxHp: number;
  shield: number;
  mana: number;
  maxMana: number;
  ad: number;
  ap: number;
  attackSpeed: number;
  armor: number;
  range: number;
  omnivamp: number;
  manaPerSec: number;
  hpRegenPctPerSec: number;
  healShieldBonus: number;
  items: ItemId[];
  mythology: MythologyTraitId;
  roles: RoleTraitId[];
  alive: boolean;
  isSummon: boolean;
  attackCooldown: number;
  moveCooldown: number;
  stunTimer: number;
  chillTimer: number;
  asBuffTimer: number;
  asBuffAmount: number;
  armorBuffTimer: number;
  armorBuffAmount: number;
  armorShred: number;
  duelistStacks: number;
  egyptianAscended: boolean;
  titansStacks: number;
  damageDealt: number;
  damageTaken: number;
  healingDone: number;
  targetId: string | null;
}

export type CombatEvent =
  | {
      type: 'attack';
      attackerId: string;
      targetId: string;
      isRanged: boolean;
      color: string;
    }
  | {
      type: 'damage';
      targetId: string;
      amount: number;
      kind: 'physical' | 'magic' | 'true';
    }
  | {
      type: 'heal';
      targetId: string;
      amount: number;
    }
  | {
      type: 'shield';
      targetId: string;
      amount: number;
    }
  | {
      type: 'ability';
      casterId: string;
      abilityName: string;
      vfxKind: 'lightning' | 'solar' | 'frost' | 'wind' | 'arcane' | 'heal' | 'shield' | 'dash' | 'summon';
      fromRow: number;
      fromCol: number;
      toRow: number;
      toCol: number;
      color: string;
      radius?: number;
    }
  | {
      type: 'summon';
      unit: CombatUnitState;
    }
  | {
      type: 'death';
      unitId: string;
    };

export interface CombatResult {
  winner: 'player' | 'enemy';
  survivingPlayerCount: number;
  survivingEnemyCount: number;
  durationSec: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'info' | 'success' | 'warning' | 'upgrade';
  createdAt: number;
}

export interface GameState {
  phase: GamePhase;
  gameMode: GameMode;
  round: number;
  maxRounds: number;
  playerHp: number;
  maxPlayerHp: number;
  gold: number;
  level: number;
  xp: number;
  xpToNext: number;
  baseTeamLimit: number;
  bonusTeamLimit: number;
  winStreak: number;
  lossStreak: number;
  prepTimeLeft: number;
  combatSpeed: 1 | 2;
  shopLocked: boolean;
  roundHistory: ('win' | 'loss')[];
  units: OwnedUnit[];
  shop: ShopOffer[];
  itemInventory: ItemId[];
  augments: AugmentId[];
  pendingAugmentChoices: AugmentId[];
  pendingArmoryChoices: ArmoryChoice[];
  activeTraits: ActiveTraitInfo[];
  lastRoundResult: {
    winner: 'player' | 'enemy';
    roundNumber: number;
    damageTaken: number;
    goldEarned: number;
    itemsGained: ItemId[];
  } | null;
  toasts: ToastMessage[];
}
