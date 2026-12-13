import { ALL_AUGMENT_IDS, AUGMENT_DEFS } from '../data/augments';
import {
  DEFAULT_REROLL_COST,
  MAX_LEVEL,
  XP_COST_GOLD,
  XP_GAIN_AMOUNT,
  XP_TO_NEXT_LEVEL,
  calculateInterest,
  calculateStreakBonus,
} from '../data/economy';
import {
  BASE_COMPONENT_IDS,
  COMPLETED_ITEM_IDS,
  ITEM_DEFS,
  combineComponents,
  isBaseComponent,
} from '../data/items';
import { ROUNDS, getRoundDef } from '../data/rounds';
import {
  ArmoryChoice,
  AugmentId,
  BENCH_SIZE,
  BOARD_COLS,
  BOARD_ROWS,
  GameMode,
  GameState,
  ItemId,
  MAX_ITEMS_PER_UNIT,
  OwnedUnit,
  PLAYER_MIN_ROW,
  PREP_DURATION_SEC,
  RoundDef,
  SlotRef,
  ToastMessage,
} from '../data/types';
import { UNIT_DEFS } from '../data/units';
import { CombatSimulator } from './combat';
import { RngFn, defaultRng, pickRandom, pickSample } from './rng';
import { getUnitSellValue, rollShop } from './shop';
import { computeActiveTraits } from './traits';
import { canCompleteMergeOnBuy, tryApplyUpgrades } from './upgrades';

export type GameListener = (state: GameState) => void;

export interface ActionFeedback {
  ok: boolean;
  reason?: string;
  upgraded?: boolean;
  upgradedInstanceIds?: string[];
}

export class GameManager {
  private state: GameState;
  private listeners = new Set<GameListener>();
  private rng: RngFn;
  private nextInstanceId = 1;
  private nextToastId = 1;
  public combatSim: CombatSimulator | null = null;
  private roundEndTimer = 0;

  constructor(rng: RngFn = defaultRng, mode: GameMode = 'standard') {
    this.rng = rng;
    this.state = this.createInitialState(mode);
  }

  private createInitialState(mode: GameMode): GameState {
    const starterComponent = pickRandom(BASE_COMPONENT_IDS, this.rng);
    const augmentChoices = pickSample(ALL_AUGMENT_IDS, 3, this.rng);
    const shop = rollShop(3, this.rng);

    return {
      phase: 'AUGMENT',
      gameMode: mode,
      round: 1,
      maxRounds: ROUNDS.length,
      playerHp: 100,
      maxPlayerHp: 100,
      gold: 10,
      level: 3,
      xp: 0,
      xpToNext: XP_TO_NEXT_LEVEL[3],
      baseTeamLimit: 3,
      bonusTeamLimit: 0,
      winStreak: 0,
      lossStreak: 0,
      prepTimeLeft: PREP_DURATION_SEC,
      combatSpeed: 1,
      shopLocked: false,
      roundHistory: [],
      units: [],
      shop,
      itemInventory: [starterComponent],
      augments: [],
      pendingAugmentChoices: augmentChoices,
      pendingArmoryChoices: [],
      activeTraits: [],
      lastRoundResult: null,
      toasts: [],
    };
  }

  public startNewGame(mode: GameMode = this.state.gameMode): void {
    this.combatSim = null;
    this.roundEndTimer = 0;
    this.nextInstanceId = 1;
    this.state = this.createInitialState(mode);
    this.addToast('Welcome to Mythfall! Choose your opening Augment.', 'info');
    this.emit();
  }

  public getState(): GameState {
    return this.state;
  }

  public subscribe(listener: GameListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    this.state = { ...this.state };
    for (const l of this.listeners) {
      l(this.state);
    }
  }

  private addToast(text: string, kind: ToastMessage['kind'] = 'info'): void {
    const toast: ToastMessage = {
      id: `t_${this.nextToastId++}`,
      text,
      kind,
      createdAt: Date.now(),
    };
    this.state.toasts = [...this.state.toasts.slice(-4), toast];
  }

  public getCurrentRoundDef(): RoundDef {
    return getRoundDef(this.state.round);
  }

  public getTeamLimit(): number {
    return this.state.baseTeamLimit + this.state.bonusTeamLimit;
  }

  public getDeployedUnits(): OwnedUnit[] {
    return this.state.units.filter((u) => u.slot.type === 'board');
  }

  public getRerollCost(): number {
    return this.state.augments.includes('merchants_favor') ? 1 : DEFAULT_REROLL_COST;
  }

  public setCombatSpeed(speed: 1 | 2): void {
    this.state.combatSpeed = speed;
    this.emit();
  }

  public toggleShopLock(): void {
    this.state.shopLocked = !this.state.shopLocked;
    this.addToast(
      this.state.shopLocked ? 'Shop Locked for next round.' : 'Shop Unlocked.',
      'info'
    );
    this.emit();
  }

  public selectAugment(augmentId: AugmentId): ActionFeedback {
    if (this.state.phase !== 'AUGMENT') {
      return { ok: false, reason: 'Not in augment selection phase.' };
    }
    if (!this.state.pendingAugmentChoices.includes(augmentId)) {
      return { ok: false, reason: 'Invalid augment choice.' };
    }

    this.state.augments = [...this.state.augments, augmentId];
    this.state.pendingAugmentChoices = [];

    const def = AUGMENT_DEFS[augmentId];
    switch (augmentId) {
      case 'golden_fleece':
        this.state.gold += 12;
        break;
      case 'scroll_of_wisdom':
        this.grantXp(8);
        this.state.gold += 4;
        break;
      case 'crown_of_command':
        this.state.bonusTeamLimit += 1;
        break;
      case 'sacred_armory': {
        const r1 = pickRandom(COMPLETED_ITEM_IDS, this.rng);
        const r2 = pickRandom(BASE_COMPONENT_IDS, this.rng);
        this.state.itemInventory = [...this.state.itemInventory, r1, r2];
        break;
      }
      case 'olympian_blessing':
        this.state.playerHp = Math.min(this.state.maxPlayerHp, this.state.playerHp + 20);
        this.state.gold += 6;
        break;
      default:
        break;
    }

    this.state.phase = 'PREP';
    this.addToast(`Augment selected: ${def.name}`, 'success');
    this.emit();
    return { ok: true };
  }

  public selectArmoryChoice(choiceId: string): ActionFeedback {
    if (this.state.phase !== 'ARMORY') {
      return { ok: false, reason: 'Not in armory phase.' };
    }
    const choice = this.state.pendingArmoryChoices.find((c) => c.id === choiceId);
    if (!choice) {
      return { ok: false, reason: 'Invalid armory choice.' };
    }

    if (choice.items.length > 0) {
      this.state.itemInventory = [...this.state.itemInventory, ...choice.items];
    }
    if (choice.gold) {
      this.state.gold += choice.gold;
    }
    if (choice.xp) {
      this.grantXp(choice.xp);
    }

    this.state.pendingArmoryChoices = [];
    this.state.phase = 'PREP';
    this.addToast(`Vault claimed: ${choice.title}`, 'success');
    this.emit();
    return { ok: true };
  }

  public buyUnit(shopIndex: number): ActionFeedback {
    if (this.state.phase !== 'PREP' && this.state.phase !== 'COMBAT') {
      return { ok: false, reason: 'Cannot buy units right now.' };
    }
    const offer = this.state.shop[shopIndex];
    if (!offer || offer.sold) {
      return { ok: false, reason: 'Shop slot is empty.' };
    }
    const def = UNIT_DEFS[offer.unitId];
    if (!def) {
      return { ok: false, reason: 'Unknown unit.' };
    }
    if (this.state.gold < def.cost) {
      this.addToast(`Need ${def.cost}g to summon ${def.name}.`, 'warning');
      this.emit();
      return { ok: false, reason: 'Not enough gold.' };
    }

    const allowBoardMerge = this.state.phase === 'PREP';
    const openBenchIdx = this.findFirstOpenBenchSlot();
    const canMergeWithFullBench = canCompleteMergeOnBuy(
      this.state.units,
      offer.unitId,
      allowBoardMerge
    );

    if (openBenchIdx === -1 && !canMergeWithFullBench) {
      this.addToast('Bench is full! Sell or deploy a unit first.', 'warning');
      this.emit();
      return { ok: false, reason: 'Bench is full.' };
    }

    this.state.gold -= def.cost;
    this.state.shop = this.state.shop.map((s) =>
      s.slotIndex === shopIndex ? { ...s, sold: true } : s
    );

    const newUnit: OwnedUnit = {
      instanceId: `u_${this.nextInstanceId++}`,
      unitId: offer.unitId,
      star: 1,
      slot: { type: 'bench', index: openBenchIdx === -1 ? 0 : openBenchIdx },
      items: [],
    };

    const nextUnits = [...this.state.units, newUnit];
    const upgradeRes = tryApplyUpgrades(nextUnits, allowBoardMerge);
    this.state.units = upgradeRes.units;
    if (upgradeRes.returnedItems.length > 0) {
      this.state.itemInventory = [...this.state.itemInventory, ...upgradeRes.returnedItems];
    }

    let upgraded = false;
    const upgradedInstanceIds: string[] = [];
    if (upgradeRes.upgradedEvents.length > 0) {
      upgraded = true;
      for (const ev of upgradeRes.upgradedEvents) {
        upgradedInstanceIds.push(ev.instanceId);
        const uDef = UNIT_DEFS[ev.unitId];
        this.addToast(`${uDef.name} ascended to ★${ev.newStar}!`, 'upgrade');
      }
    } else {
      this.addToast(`Summoned ${def.name} (-${def.cost}g)`, 'info');
    }

    this.recomputeTraits();
    this.emit();
    return { ok: true, upgraded, upgradedInstanceIds };
  }

  public sellUnit(instanceId: string): ActionFeedback {
    const unit = this.state.units.find((u) => u.instanceId === instanceId);
    if (!unit) return { ok: false, reason: 'Unit not found.' };

    if (this.state.phase === 'COMBAT' && unit.slot.type === 'board') {
      this.addToast('Cannot sell deployed units during combat.', 'warning');
      this.emit();
      return { ok: false, reason: 'Board is locked during combat.' };
    }
    if (this.state.phase !== 'PREP' && this.state.phase !== 'COMBAT') {
      return { ok: false, reason: 'Cannot sell units right now.' };
    }

    const refund = getUnitSellValue(unit);
    const def = UNIT_DEFS[unit.unitId];
    this.state.gold += refund;
    if (unit.items.length > 0) {
      this.state.itemInventory = [...this.state.itemInventory, ...unit.items];
    }
    this.state.units = this.state.units.filter((u) => u.instanceId !== instanceId);
    this.recomputeTraits();
    this.addToast(`Dismissed ${def.name} (+${refund}g)`, 'info');
    this.emit();
    return { ok: true };
  }

  public rerollShop(): ActionFeedback {
    if (this.state.phase !== 'PREP' && this.state.phase !== 'COMBAT') {
      return { ok: false, reason: 'Cannot reroll right now.' };
    }
    const cost = this.getRerollCost();
    if (this.state.gold < cost) {
      this.addToast(`Need ${cost}g to reroll shop.`, 'warning');
      this.emit();
      return { ok: false, reason: 'Not enough gold.' };
    }
    this.state.gold -= cost;
    this.state.shopLocked = false;
    this.state.shop = rollShop(this.state.level, this.rng);
    this.emit();
    return { ok: true };
  }

  public buyXp(): ActionFeedback {
    if (this.state.phase !== 'PREP' && this.state.phase !== 'COMBAT') {
      return { ok: false, reason: 'Cannot buy XP right now.' };
    }
    if (this.state.level >= MAX_LEVEL) {
      this.addToast('Already at maximum level!', 'info');
      this.emit();
      return { ok: false, reason: 'Max level reached.' };
    }
    if (this.state.gold < XP_COST_GOLD) {
      this.addToast(`Need ${XP_COST_GOLD}g to buy XP.`, 'warning');
      this.emit();
      return { ok: false, reason: 'Not enough gold.' };
    }
    this.state.gold -= XP_COST_GOLD;
    this.grantXp(XP_GAIN_AMOUNT);
    this.emit();
    return { ok: true };
  }

  private grantXp(amount: number): void {
    if (this.state.level >= MAX_LEVEL) return;
    this.state.xp += amount;
    while (this.state.level < MAX_LEVEL && this.state.xp >= this.state.xpToNext) {
      this.state.xp -= this.state.xpToNext;
      this.state.level += 1;
      this.state.baseTeamLimit = this.state.level;
      this.state.xpToNext = XP_TO_NEXT_LEVEL[this.state.level] ?? 0;
      this.addToast(
        `Level Up! Reached Level ${this.state.level} (Team Cap ${this.getTeamLimit()})`,
        'success'
      );
    }
    if (this.state.level >= MAX_LEVEL) {
      this.state.xp = 0;
      this.state.xpToNext = 0;
    }
  }

  public moveUnit(instanceId: string, targetSlot: SlotRef): ActionFeedback {
    if (this.state.phase !== 'PREP') {
      this.addToast('Board is locked during combat!', 'warning');
      this.emit();
      return { ok: false, reason: 'Board is locked.' };
    }

    const unit = this.state.units.find((u) => u.instanceId === instanceId);
    if (!unit) return { ok: false, reason: 'Unit not found.' };

    if (targetSlot.type === 'board') {
      if (
        targetSlot.row < PLAYER_MIN_ROW ||
        targetSlot.row >= BOARD_ROWS ||
        targetSlot.col < 0 ||
        targetSlot.col >= BOARD_COLS
      ) {
        this.addToast('Place units on your half of the board (front 3 rows).', 'warning');
        this.emit();
        return { ok: false, reason: 'Invalid board cell.' };
      }
    } else if (targetSlot.index < 0 || targetSlot.index >= BENCH_SIZE) {
      return { ok: false, reason: 'Invalid bench slot.' };
    }

    if (
      unit.slot.type === targetSlot.type &&
      ((unit.slot.type === 'board' &&
        targetSlot.type === 'board' &&
        unit.slot.row === targetSlot.row &&
        unit.slot.col === targetSlot.col) ||
        (unit.slot.type === 'bench' &&
          targetSlot.type === 'bench' &&
          unit.slot.index === targetSlot.index))
    ) {
      return { ok: true };
    }

    const occupant = this.findUnitAtSlot(targetSlot);
    const deployedCount = this.getDeployedUnits().length;
    const teamLimit = this.getTeamLimit();

    if (unit.slot.type === 'bench' && targetSlot.type === 'board' && !occupant) {
      if (deployedCount >= teamLimit) {
        this.addToast(
          `Team limit reached (${deployedCount}/${teamLimit}). Level up or swap!`,
          'warning'
        );
        this.emit();
        return { ok: false, reason: 'Team limit reached.' };
      }
    }

    const prevSlot = unit.slot;
    this.state.units = this.state.units.map((u) => {
      if (u.instanceId === unit.instanceId) {
        return { ...u, slot: targetSlot };
      }
      if (occupant && u.instanceId === occupant.instanceId) {
        return { ...u, slot: prevSlot };
      }
      return u;
    });

    this.recomputeTraits();
    this.emit();
    return { ok: true };
  }

  public equipItem(itemId: ItemId, unitInstanceId: string): ActionFeedback {
    if (this.state.phase !== 'PREP') {
      this.addToast('Items can only be equipped during Preparation.', 'warning');
      this.emit();
      return { ok: false, reason: 'Not in Prep phase.' };
    }
    const itemIdx = this.state.itemInventory.indexOf(itemId);
    if (itemIdx === -1) {
      return { ok: false, reason: 'Item not in inventory.' };
    }
    const unit = this.state.units.find((u) => u.instanceId === unitInstanceId);
    if (!unit) return { ok: false, reason: 'Unit not found.' };

    // Check if equipping a base component onto a unit that already holds a base component
    if (isBaseComponent(itemId)) {
      const existingCompIdx = unit.items.findIndex((i) => isBaseComponent(i));
      if (existingCompIdx !== -1) {
        const combined = combineComponents(unit.items[existingCompIdx], itemId);
        if (combined) {
          const nextInv = [...this.state.itemInventory];
          nextInv.splice(itemIdx, 1);
          this.state.itemInventory = nextInv;

          const nextItems = [...unit.items];
          nextItems[existingCompIdx] = combined;
          this.state.units = this.state.units.map((u) =>
            u.instanceId === unitInstanceId ? { ...u, items: nextItems } : u
          );

          this.addToast(
            `Forged ${ITEM_DEFS[combined].name} on ${UNIT_DEFS[unit.unitId].name}!`,
            'upgrade'
          );
          this.emit();
          return { ok: true, upgraded: true };
        }
      }
    }

    if (unit.items.length >= MAX_ITEMS_PER_UNIT) {
      this.addToast(
        `${UNIT_DEFS[unit.unitId].name} already holds ${MAX_ITEMS_PER_UNIT} relics!`,
        'warning'
      );
      this.emit();
      return { ok: false, reason: 'Unit item slots full.' };
    }

    const nextInv = [...this.state.itemInventory];
    nextInv.splice(itemIdx, 1);
    this.state.itemInventory = nextInv;
    this.state.units = this.state.units.map((u) =>
      u.instanceId === unitInstanceId ? { ...u, items: [...u.items, itemId] } : u
    );

    this.addToast(
      `Equipped ${ITEM_DEFS[itemId].name} to ${UNIT_DEFS[unit.unitId].name}.`,
      'success'
    );
    this.emit();
    return { ok: true };
  }

  public unequipItem(unitInstanceId: string, itemIndex: number): ActionFeedback {
    if (this.state.phase !== 'PREP') {
      this.addToast('Relics can only be moved during Preparation.', 'warning');
      this.emit();
      return { ok: false, reason: 'Not in Prep phase.' };
    }
    const unit = this.state.units.find((u) => u.instanceId === unitInstanceId);
    if (!unit || itemIndex < 0 || itemIndex >= unit.items.length) {
      return { ok: false, reason: 'Item not found on unit.' };
    }

    const removed = unit.items[itemIndex];
    const nextUnitItems = [...unit.items];
    nextUnitItems.splice(itemIndex, 1);

    this.state.units = this.state.units.map((u) =>
      u.instanceId === unitInstanceId ? { ...u, items: nextUnitItems } : u
    );
    this.state.itemInventory = [...this.state.itemInventory, removed];
    this.addToast(`Unequipped ${ITEM_DEFS[removed].name} back to inventory.`, 'info');
    this.emit();
    return { ok: true };
  }

  public startCombat(): ActionFeedback {
    if (this.state.phase !== 'PREP') {
      return { ok: false, reason: 'Not in Prep phase.' };
    }

    let deployed = this.getDeployedUnits();
    if (deployed.length === 0) {
      const benchUnits = this.state.units.filter((u) => u.slot.type === 'bench');
      if (benchUnits.length > 0) {
        const toPlace = benchUnits.slice(0, this.getTeamLimit());
        let col = 1;
        for (const bu of toPlace) {
          this.moveUnit(bu.instanceId, { type: 'board', row: 4, col: col % BOARD_COLS });
          col++;
        }
        deployed = this.getDeployedUnits();
        this.addToast('Auto-deployed bench units for battle!', 'info');
      }
    }

    const roundDef = this.getCurrentRoundDef();
    this.combatSim = new CombatSimulator(
      deployed,
      roundDef.enemyUnits,
      this.state.augments,
      this.rng
    );
    this.state.phase = 'COMBAT';
    this.emit();
    return { ok: true };
  }

  public tick(dtSec: number): void {
    if (this.state.phase === 'PREP') {
      this.state.prepTimeLeft = Math.max(0, this.state.prepTimeLeft - dtSec);
      if (this.state.prepTimeLeft <= 0) {
        this.startCombat();
      } else {
        this.emit();
      }
      return;
    }

    if (this.state.phase === 'COMBAT' && this.combatSim) {
      this.combatSim.step(dtSec * this.state.combatSpeed);
      if (this.combatSim.status !== 'RUNNING' && this.combatSim.result) {
        this.resolveCombatEnd();
      } else {
        this.emit();
      }
      return;
    }

    if (this.state.phase === 'ROUND_END') {
      this.roundEndTimer -= dtSec;
      if (this.roundEndTimer <= 0) {
        this.advanceToNextRound();
      }
    }
  }

  private resolveCombatEnd(): void {
    if (!this.combatSim || !this.combatSim.result) return;
    const res = this.combatSim.result;
    const roundDef = this.getCurrentRoundDef();

    let damageTaken = 0;
    if (res.winner === 'player') {
      this.state.winStreak += 1;
      this.state.lossStreak = 0;
      this.state.roundHistory = [...this.state.roundHistory, 'win'];
    } else {
      this.state.lossStreak += 1;
      this.state.winStreak = 0;
      this.state.roundHistory = [...this.state.roundHistory, 'loss'];
      damageTaken = roundDef.playerDamageOnLoss + res.survivingEnemyCount * 2;
      this.state.playerHp = Math.max(0, this.state.playerHp - damageTaken);
    }

    const interest = calculateInterest(this.state.gold);
    const streak = calculateStreakBonus(this.state.winStreak, this.state.lossStreak);
    const winBonus = res.winner === 'player' ? 1 : 0;
    const goldEarned = roundDef.baseGoldReward + interest + streak + winBonus;
    this.state.gold += goldEarned;

    const itemsGained: ItemId[] = [];
    for (let i = 0; i < roundDef.itemRewardCount; i++) {
      itemsGained.push(pickRandom(BASE_COMPONENT_IDS, this.rng));
    }
    if (itemsGained.length > 0) {
      this.state.itemInventory = [...this.state.itemInventory, ...itemsGained];
    }

    this.state.lastRoundResult = {
      winner: res.winner,
      roundNumber: this.state.round,
      damageTaken,
      goldEarned,
      itemsGained,
    };

    if (this.state.playerHp <= 0) {
      this.state.phase = 'DEFEAT';
      this.addToast('Defeat! Your Pantheon has fallen.', 'warning');
      this.emit();
      return;
    }

    if (
      this.state.gameMode === 'standard' &&
      this.state.round >= this.state.maxRounds &&
      res.winner === 'player'
    ) {
      this.state.phase = 'VICTORY';
      this.addToast('Victory! You conquered the Celestial Convergence!', 'upgrade');
      this.emit();
      return;
    }

    this.state.phase = 'ROUND_END';
    this.roundEndTimer = 2.0;
    this.emit();
  }

  public advanceToNextRound(): void {
    if (this.state.phase !== 'ROUND_END') return;
    const prevRoundDef = this.getCurrentRoundDef();
    this.combatSim = null;

    if (this.state.gameMode === 'standard' && this.state.round >= this.state.maxRounds) {
      this.state.phase = 'VICTORY';
      this.emit();
      return;
    }

    this.state.round += 1;
    this.grantXp(2);

    const upgradeRes = tryApplyUpgrades(this.state.units, true);
    this.state.units = upgradeRes.units;
    if (upgradeRes.returnedItems.length > 0) {
      this.state.itemInventory = [...this.state.itemInventory, ...upgradeRes.returnedItems];
    }
    for (const ev of upgradeRes.upgradedEvents) {
      this.addToast(`${UNIT_DEFS[ev.unitId].name} ascended to ★${ev.newStar}!`, 'upgrade');
    }

    if (!this.state.shopLocked) {
      this.state.shop = rollShop(this.state.level, this.rng);
    } else {
      this.state.shopLocked = false;
      this.addToast('Locked shop preserved for this round.', 'info');
    }

    this.state.prepTimeLeft = PREP_DURATION_SEC;
    this.recomputeTraits();

    const nextRoundDef = this.getCurrentRoundDef();
    if (nextRoundDef.hasAugment) {
      const available = ALL_AUGMENT_IDS.filter((id) => !this.state.augments.includes(id));
      const pool = available.length >= 3 ? available : ALL_AUGMENT_IDS;
      this.state.pendingAugmentChoices = pickSample(pool, 3, this.rng);
      this.state.phase = 'AUGMENT';
    } else if (prevRoundDef.hasArmory) {
      this.state.pendingArmoryChoices = this.generateArmoryChoices();
      this.state.phase = 'ARMORY';
    } else {
      this.state.phase = 'PREP';
    }

    this.emit();
  }

  private generateArmoryChoices(): ArmoryChoice[] {
    const c1 = pickRandom(BASE_COMPONENT_IDS, this.rng);
    const c2 = pickRandom(BASE_COMPONENT_IDS, this.rng);
    const completed = pickRandom(COMPLETED_ITEM_IDS, this.rng);
    return [
      {
        id: 'armory_comp_gold',
        title: `${ITEM_DEFS[c1].name} + 3g`,
        icon: ITEM_DEFS[c1].icon,
        description: `Receive ${ITEM_DEFS[c1].name} (${ITEM_DEFS[c1].shortTag}) and +3 Gold.`,
        items: [c1],
        gold: 3,
      },
      {
        id: 'armory_comp_xp',
        title: `${ITEM_DEFS[c2].name} + 4 XP`,
        icon: ITEM_DEFS[c2].icon,
        description: `Receive ${ITEM_DEFS[c2].name} (${ITEM_DEFS[c2].shortTag}) and +4 XP.`,
        items: [c2],
        xp: 4,
      },
      {
        id: 'armory_legendary',
        title: ITEM_DEFS[completed].name,
        icon: ITEM_DEFS[completed].icon,
        description: `Forge a completed Legendary Relic: ${ITEM_DEFS[completed].description}`,
        items: [completed],
      },
    ];
  }

  private recomputeTraits(): void {
    this.state.activeTraits = computeActiveTraits(this.getDeployedUnits());
  }

  private findFirstOpenBenchSlot(): number {
    const used = new Set<number>();
    for (const u of this.state.units) {
      if (u.slot.type === 'bench') used.add(u.slot.index);
    }
    for (let i = 0; i < BENCH_SIZE; i++) {
      if (!used.has(i)) return i;
    }
    return -1;
  }

  private findUnitAtSlot(slot: SlotRef): OwnedUnit | undefined {
    return this.state.units.find((u) => {
      if (u.slot.type !== slot.type) return false;
      if (u.slot.type === 'board' && slot.type === 'board') {
        return u.slot.row === slot.row && u.slot.col === slot.col;
      }
      if (u.slot.type === 'bench' && slot.type === 'bench') {
        return u.slot.index === slot.index;
      }
      return false;
    });
  }
}
