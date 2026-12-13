import { STAR_STAT_MULTIPLIERS } from '../data/economy';
import {
  ActiveTraitInfo,
  AugmentId,
  BOARD_COLS,
  BOARD_ROWS,
  CombatEvent,
  CombatResult,
  CombatUnitState,
  OwnedUnit,
  RoundEnemySpec,
} from '../data/types';
import { UNIT_DEFS } from '../data/units';
import { RngFn, defaultRng } from './rng';
import { computeUnitStats } from './stats';
import { computeActiveTraits, getTraitTier } from './traits';

export const CELL_SIZE = 1.35;

export function boardToWorld(row: number, col: number): { x: number; z: number } {
  const x = (col - (BOARD_COLS - 1) / 2) * CELL_SIZE;
  const z = (row - (BOARD_ROWS - 1) / 2) * CELL_SIZE;
  return { x, z };
}

function chebyshevDist(r1: number, c1: number, r2: number, c2: number): number {
  return Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2));
}

export class CombatSimulator {
  public units: CombatUnitState[] = [];
  public elapsedSec = 0;
  public status: 'RUNNING' | 'PLAYER_WIN' | 'ENEMY_WIN' = 'RUNNING';
  public result: CombatResult | null = null;
  private events: CombatEvent[] = [];
  private playerTraits: ActiveTraitInfo[];
  private enemyTraits: ActiveTraitInfo[];
  private summonCounter = 0;
  private rng: RngFn;

  constructor(
    playerBoardUnits: OwnedUnit[],
    enemySpecs: RoundEnemySpec[],
    playerAugments: AugmentId[],
    rng: RngFn = defaultRng
  ) {
    this.rng = rng;
    this.playerTraits = computeActiveTraits(playerBoardUnits);

    // Build virtual OwnedUnit list for enemy trait calculation
    const enemyOwned: OwnedUnit[] = enemySpecs.map((e, idx) => ({
      instanceId: `enemy_${idx}`,
      unitId: e.unitId,
      star: e.star,
      slot: { type: 'board', row: e.row, col: e.col },
      items: e.items ? [...e.items] : [],
    }));
    this.enemyTraits = computeActiveTraits(enemyOwned);

    for (const u of playerBoardUnits) {
      if (u.slot.type !== 'board') continue;
      const isFrontline = u.slot.row === 3 || u.slot.row === 4;
      this.units.push(
        this.createCombatUnit(
          u.instanceId,
          u.unitId,
          'player',
          u.star,
          u.slot.row,
          u.slot.col,
          u.items,
          this.playerTraits,
          playerAugments,
          isFrontline
        )
      );
    }

    for (let i = 0; i < enemySpecs.length; i++) {
      const e = enemySpecs[i];
      this.units.push(
        this.createCombatUnit(
          `enemy_${i}_${e.unitId}`,
          e.unitId,
          'enemy',
          e.star,
          e.row,
          e.col,
          e.items ?? [],
          this.enemyTraits,
          [],
          false
        )
      );
    }

    this.checkWinCondition();
  }

  private createCombatUnit(
    instanceId: string,
    unitId: string,
    team: 'player' | 'enemy',
    star: 1 | 2 | 3,
    row: number,
    col: number,
    items: OwnedUnit['items'],
    traits: ActiveTraitInfo[],
    augments: AugmentId[],
    isFrontline: boolean
  ): CombatUnitState {
    const def = UNIT_DEFS[unitId];
    const stats = computeUnitStats({
      unitId,
      star,
      items,
      activeTraits: traits,
      augments,
      isFrontline,
    });
    const { x, z } = boardToWorld(row, col);
    return {
      instanceId,
      unitId,
      name: def.name,
      team,
      star,
      row,
      col,
      x,
      z,
      facingYaw: team === 'player' ? Math.PI : 0,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      shield: stats.startShield,
      mana: stats.startMana,
      maxMana: stats.maxMana,
      ad: stats.ad,
      ap: stats.ap,
      attackSpeed: stats.attackSpeed,
      armor: stats.armor,
      range: stats.range,
      omnivamp: stats.omnivamp,
      manaPerSec: stats.manaPerSec,
      hpRegenPctPerSec: stats.hpRegenPctPerSec,
      healShieldBonus: stats.healShieldBonus,
      items: [...items],
      mythology: def.mythology,
      roles: [...def.roles],
      alive: true,
      isSummon: Boolean(def.isSummonOnly),
      attackCooldown: 0.25,
      moveCooldown: 0,
      stunTimer: 0,
      chillTimer: 0,
      asBuffTimer: 0,
      asBuffAmount: 0,
      armorBuffTimer: 0,
      armorBuffAmount: 0,
      armorShred: 0,
      duelistStacks: 0,
      egyptianAscended: false,
      titansStacks: 0,
      damageDealt: 0,
      damageTaken: 0,
      healingDone: 0,
      targetId: null,
    };
  }

  public drainEvents(): CombatEvent[] {
    if (this.events.length === 0) return [];
    const copy = this.events;
    this.events = [];
    return copy;
  }

  public step(rawDt: number): void {
    if (this.status !== 'RUNNING') return;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.elapsedSec += dt;

    // Overtime scaling after 35s
    const overtimeMult =
      this.elapsedSec > 35 ? 1 + (this.elapsedSec - 35) * 0.12 : 1;

    // Update timers, passive regen, and Egyptian 5s ascension
    for (const u of this.units) {
      if (!u.alive) continue;

      if (u.stunTimer > 0) u.stunTimer = Math.max(0, u.stunTimer - dt);
      if (u.chillTimer > 0) u.chillTimer = Math.max(0, u.chillTimer - dt);
      if (u.asBuffTimer > 0) {
        u.asBuffTimer = Math.max(0, u.asBuffTimer - dt);
        if (u.asBuffTimer === 0) u.asBuffAmount = 0;
      }
      if (u.armorBuffTimer > 0) {
        u.armorBuffTimer = Math.max(0, u.armorBuffTimer - dt);
        if (u.armorBuffTimer === 0) u.armorBuffAmount = 0;
      }
      if (u.attackCooldown > 0) u.attackCooldown = Math.max(0, u.attackCooldown - dt);
      if (u.moveCooldown > 0) u.moveCooldown = Math.max(0, u.moveCooldown - dt);

      // Smoothly interpolate visual position toward grid cell
      const targetPos = boardToWorld(u.row, u.col);
      const lerpFactor = Math.min(1, dt * 10);
      u.x += (targetPos.x - u.x) * lerpFactor;
      u.z += (targetPos.z - u.z) * lerpFactor;

      // Norse HP regen
      if (u.hpRegenPctPerSec > 0 && u.hp < u.maxHp) {
        const healAmt = u.maxHp * u.hpRegenPctPerSec * dt;
        u.hp = Math.min(u.maxHp, u.hp + healAmt);
      }

      // Soul Lantern Mana regen
      if (u.manaPerSec > 0 && !u.isSummon) {
        u.mana = Math.min(u.maxMana, u.mana + u.manaPerSec * dt);
      }

      // Egyptian 5s Solar Ascension
      if (!u.egyptianAscended && this.elapsedSec >= 5 && u.mythology === 'egyptian') {
        const traits = u.team === 'player' ? this.playerTraits : this.enemyTraits;
        const egyptTier = getTraitTier(traits, 'egyptian');
        if (egyptTier > 0) {
          u.egyptianAscended = true;
          u.attackSpeed = Number((u.attackSpeed * (egyptTier === 1 ? 1.25 : 1.55)).toFixed(2));
          const shieldAmt = (egyptTier === 1 ? 150 : 320) * (1 + u.healShieldBonus);
          u.shield += Math.round(shieldAmt);
          this.events.push({
            type: 'shield',
            targetId: u.instanceId,
            amount: Math.round(shieldAmt),
          });
        }
      }
    }

    // Unit actions
    for (const u of this.units) {
      if (!u.alive || u.stunTimer > 0) continue;

      const target = this.findNearestEnemy(u);
      if (!target) continue;
      u.targetId = target.instanceId;

      const dist = chebyshevDist(u.row, u.col, target.row, target.col);
      // Update facing toward target
      const tp = boardToWorld(target.row, target.col);
      const dx = tp.x - u.x;
      const dz = tp.z - u.z;
      if (Math.abs(dx) > 0.01 || Math.abs(dz) > 0.01) {
        u.facingYaw = Math.atan2(dx, dz);
      }

      // Cast ability if mana is full and in range (or support unit)
      if (!u.isSummon && u.mana >= u.maxMana && dist <= Math.max(u.range, 2)) {
        this.castAbility(u, target, overtimeMult);
        continue;
      }

      if (dist <= u.range) {
        if (u.attackCooldown <= 0) {
          this.performBasicAttack(u, target, overtimeMult);
        }
      } else if (u.moveCooldown <= 0) {
        this.stepToward(u, target);
      }
    }

    // Hard tie-break at 60s
    if (this.elapsedSec >= 60 && this.status === 'RUNNING') {
      const playerHpSum = this.units
        .filter((u) => u.alive && u.team === 'player')
        .reduce((s, u) => s + u.hp, 0);
      const enemyHpSum = this.units
        .filter((u) => u.alive && u.team === 'enemy')
        .reduce((s, u) => s + u.hp, 0);
      const winner = playerHpSum >= enemyHpSum ? 'player' : 'enemy';
      this.finishCombat(winner);
      return;
    }

    this.checkWinCondition();
  }

  private findNearestEnemy(unit: CombatUnitState): CombatUnitState | null {
    let best: CombatUnitState | null = null;
    let bestDist = Infinity;
    for (const other of this.units) {
      if (!other.alive || other.team === unit.team) continue;
      const d = chebyshevDist(unit.row, unit.col, other.row, other.col);
      if (d < bestDist || (d === bestDist && best && other.hp < best.hp)) {
        best = other;
        bestDist = d;
      }
    }
    return best;
  }

  private isCellOccupied(row: number, col: number, ignoreId?: string): boolean {
    return this.units.some(
      (u) => u.alive && u.instanceId !== ignoreId && u.row === row && u.col === col
    );
  }

  private stepToward(unit: CombatUnitState, target: CombatUnitState): void {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
    let bestRow = unit.row;
    let bestCol = unit.col;
    let bestDist = chebyshevDist(unit.row, unit.col, target.row, target.col);

    for (const [dr, dc] of dirs) {
      const nr = unit.row + dr;
      const nc = unit.col + dc;
      if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue;
      if (this.isCellOccupied(nr, nc, unit.instanceId)) continue;
      const d = chebyshevDist(nr, nc, target.row, target.col);
      if (d < bestDist) {
        bestDist = d;
        bestRow = nr;
        bestCol = nc;
      }
    }

    if (bestRow !== unit.row || bestCol !== unit.col) {
      unit.row = bestRow;
      unit.col = bestCol;
      unit.moveCooldown = 0.42;
    } else {
      unit.moveCooldown = 0.15;
    }
  }

  private getEffectiveAttackSpeed(u: CombatUnitState): number {
    const traits = u.team === 'player' ? this.playerTraits : this.enemyTraits;
    const duelistTier = getTraitTier(traits, 'duelist');
    const duelistBonus =
      duelistTier > 0 && u.roles.includes('duelist')
        ? u.duelistStacks * (duelistTier === 1 ? 0.1 : 0.22)
        : 0;
    const chillMult = u.chillTimer > 0 ? 0.78 : 1;
    return Math.max(0.25, u.attackSpeed * (1 + duelistBonus + u.asBuffAmount) * chillMult);
  }

  private performBasicAttack(
    attacker: CombatUnitState,
    target: CombatUnitState,
    overtimeMult: number
  ): void {
    const def = UNIT_DEFS[attacker.unitId];
    const effAs = this.getEffectiveAttackSpeed(attacker);
    attacker.attackCooldown = 1 / effAs;

    this.events.push({
      type: 'attack',
      attackerId: attacker.instanceId,
      targetId: target.instanceId,
      isRanged: attacker.range > 1,
      color: def.visual.accentColor,
    });

    this.dealDamage(attacker, target, attacker.ad * overtimeMult, 'physical');

    // Sunforge Blade passive
    if (
      target.alive &&
      attacker.items.includes('sunforge_blade') &&
      target.hp > target.maxHp * 0.5
    ) {
      this.dealDamage(attacker, target, 12 * overtimeMult, 'true');
    }

    // Titan's Resolve passive on attack
    if (attacker.items.includes('titans_resolve') && attacker.titansStacks < 25) {
      attacker.titansStacks++;
      attacker.ad += 2;
      attacker.ap += 2;
    }

    // Frostbite Fang passive
    if (target.alive && attacker.items.includes('frost_fang')) {
      target.chillTimer = Math.max(target.chillTimer, 2.0);
    }

    // Duelist stacks
    if (attacker.roles.includes('duelist') && attacker.duelistStacks < 6) {
      attacker.duelistStacks++;
    }

    // Mana gain
    if (!attacker.isSummon) {
      attacker.mana = Math.min(attacker.maxMana, attacker.mana + 10);
    }
    if (target.alive && !target.isSummon) {
      target.mana = Math.min(target.maxMana, target.mana + 5);
    }
  }

  private dealDamage(
    attacker: CombatUnitState,
    target: CombatUnitState,
    rawAmount: number,
    kind: 'physical' | 'magic' | 'true'
  ): number {
    if (!target.alive) return 0;

    let amount = rawAmount;
    if (kind === 'physical') {
      const effectiveArmor = Math.max(
        0,
        target.armor + target.armorBuffAmount - target.armorShred
      );
      amount = rawAmount * (100 / (100 + effectiveArmor));
    } else if (kind === 'magic') {
      const mr = Math.max(0, (target.armor + target.armorBuffAmount) * 0.4 - target.armorShred);
      amount = rawAmount * (100 / (100 + mr));
    }

    const dmg = Math.max(1, Math.round(amount));
    attacker.damageDealt += dmg;
    target.damageTaken += dmg;

    // Titan's Resolve passive on hit taken
    if (target.items.includes('titans_resolve') && target.titansStacks < 25) {
      target.titansStacks++;
      target.ad += 2;
      target.ap += 2;
    }

    let remaining = dmg;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, remaining);
      target.shield -= absorbed;
      remaining -= absorbed;
    }

    if (remaining > 0) {
      target.hp = Math.max(0, target.hp - remaining);
    }

    this.events.push({
      type: 'damage',
      targetId: target.instanceId,
      amount: dmg,
      kind,
    });

    // Omnivamp healing
    if (attacker.omnivamp > 0 && attacker.alive) {
      const vampHeal = Math.round(dmg * attacker.omnivamp);
      if (vampHeal > 0) {
        this.applyHeal(attacker, attacker, vampHeal);
      }
    }

    if (target.hp <= 0) {
      target.alive = false;
      this.events.push({ type: 'death', unitId: target.instanceId });
    }

    return dmg;
  }

  private applyHeal(healer: CombatUnitState, target: CombatUnitState, baseAmount: number): void {
    if (!target.alive) return;
    const amt = Math.max(1, Math.round(baseAmount * (1 + healer.healShieldBonus)));
    target.hp = Math.min(target.maxHp, target.hp + amt);
    healer.healingDone += amt;
    this.events.push({ type: 'heal', targetId: target.instanceId, amount: amt });
  }

  private applyShield(caster: CombatUnitState, target: CombatUnitState, baseAmount: number): void {
    if (!target.alive) return;
    const amt = Math.max(1, Math.round(baseAmount * (1 + caster.healShieldBonus)));
    target.shield += amt;
    this.events.push({ type: 'shield', targetId: target.instanceId, amount: amt });
  }

  private castAbility(
    caster: CombatUnitState,
    primaryTarget: CombatUnitState,
    overtimeMult: number
  ): void {
    const def = UNIT_DEFS[caster.unitId];
    const starAbilityMult = STAR_STAT_MULTIPLIERS[caster.star].ability;
    const apBonus = caster.ap;
    caster.mana = 0;

    // Storm Crown item passive
    if (caster.items.includes('storm_crown')) {
      this.applyShield(caster, caster, 120);
    }

    // Japanese Kami trait passive: heal & mana all Japanese allies on cast
    if (caster.mythology === 'japanese') {
      const traits = caster.team === 'player' ? this.playerTraits : this.enemyTraits;
      const kamiTier = getTraitTier(traits, 'japanese');
      if (kamiTier > 0) {
        const healAmt = kamiTier === 1 ? 80 : 180;
        const manaAmt = kamiTier === 1 ? 10 : 20;
        for (const ally of this.units) {
          if (ally.alive && ally.team === caster.team && ally.mythology === 'japanese') {
            this.applyHeal(caster, ally, healAmt);
            if (!ally.isSummon) {
              ally.mana = Math.min(ally.maxMana, ally.mana + manaAmt);
            }
          }
        }
      }
    }

    const enemies = this.units.filter((u) => u.alive && u.team !== caster.team);
    const allies = this.units.filter((u) => u.alive && u.team === caster.team);

    const emitVfx = (
      vfxKind: Extract<CombatEvent, { type: 'ability' }>['vfxKind'],
      toRow = primaryTarget.row,
      toCol = primaryTarget.col,
      radius = 1
    ) => {
      this.events.push({
        type: 'ability',
        casterId: caster.instanceId,
        abilityName: def.abilityName,
        vfxKind,
        fromRow: caster.row,
        fromCol: caster.col,
        toRow,
        toCol,
        color: def.visual.accentColor,
        radius,
      });
    };

    switch (caster.unitId) {
      case 'satyr': {
        this.dealDamage(caster, primaryTarget, caster.ad * 1.7 * overtimeMult, 'physical');
        caster.asBuffAmount = 0.4;
        caster.asBuffTimer = 4.0;
        emitVfx('wind');
        break;
      }
      case 'draugr': {
        this.applyShield(caster, caster, (220 * starAbilityMult + apBonus) * overtimeMult);
        for (const e of enemies) {
          if (chebyshevDist(caster.row, caster.col, e.row, e.col) <= 1) {
            e.chillTimer = Math.max(e.chillTimer, 3.0);
          }
        }
        emitVfx('frost', caster.row, caster.col, 1.4);
        break;
      }
      case 'scarab': {
        const dmg = (130 * starAbilityMult + apBonus) * overtimeMult;
        for (const e of enemies) {
          if (chebyshevDist(caster.row, caster.col, e.row, e.col) <= 1) {
            this.dealDamage(caster, e, dmg, 'magic');
          }
        }
        caster.armorBuffAmount = 30;
        caster.armorBuffTimer = 4.0;
        emitVfx('solar', caster.row, caster.col, 1.4);
        break;
      }
      case 'kodama': {
        const lowest = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (lowest) {
          this.applyHeal(caster, lowest, 190 * starAbilityMult + apBonus * 1.4);
          if (!lowest.isSummon) lowest.mana = Math.min(lowest.maxMana, lowest.mana + 15);
          emitVfx('heal', lowest.row, lowest.col, 1.2);
        }
        break;
      }
      case 'harpy': {
        const nearby = [...enemies]
          .sort(
            (a, b) =>
              chebyshevDist(primaryTarget.row, primaryTarget.col, a.row, a.col) -
              chebyshevDist(primaryTarget.row, primaryTarget.col, b.row, b.col)
          )
          .slice(0, 3);
        for (const e of nearby) {
          this.dealDamage(caster, e, caster.ad * 1.25 * overtimeMult, 'physical');
        }
        emitVfx('wind');
        break;
      }
      case 'valkyrie': {
        this.dealDamage(caster, primaryTarget, caster.ad * 1.65 * overtimeMult, 'physical');
        for (const a of allies) {
          if (chebyshevDist(caster.row, caster.col, a.row, a.col) <= 1) {
            a.asBuffAmount = Math.max(a.asBuffAmount, 0.25);
            a.asBuffTimer = Math.max(a.asBuffTimer, 4.0);
          }
        }
        emitVfx('shield', caster.row, caster.col, 1.5);
        break;
      }
      case 'kitsune': {
        const targets = enemies.slice(0, 2);
        const dmg = (130 * starAbilityMult + apBonus * 1.15) * overtimeMult;
        for (const t of targets) {
          this.dealDamage(caster, t, dmg, 'magic');
          t.armorShred += 15;
        }
        emitVfx('arcane');
        break;
      }
      case 'bastet': {
        const weakest = [...enemies].sort((a, b) => a.hp - b.hp)[0] ?? primaryTarget;
        this.dashNearTarget(caster, weakest);
        this.dealDamage(caster, weakest, caster.ad * 1.85 * overtimeMult, 'physical');
        this.applyShield(caster, caster, 160 * starAbilityMult);
        emitVfx('dash', weakest.row, weakest.col, 1.0);
        break;
      }
      case 'centaur': {
        this.dealDamage(caster, primaryTarget, caster.ad * 2.1 * overtimeMult, 'physical');
        primaryTarget.stunTimer = Math.max(primaryTarget.stunTimer, 1.2);
        emitVfx('wind');
        break;
      }
      case 'fenrir': {
        const biteDmg = this.dealDamage(
          caster,
          primaryTarget,
          caster.ad * 2.2 * overtimeMult,
          'physical'
        );
        this.applyHeal(caster, caster, Math.round(biteDmg * 0.5));
        for (const e of enemies) {
          if (chebyshevDist(caster.row, caster.col, e.row, e.col) <= 1) {
            e.chillTimer = Math.max(e.chillTimer, 2.5);
          }
        }
        emitVfx('frost', caster.row, caster.col, 1.5);
        break;
      }
      case 'anubis': {
        const beefiest = [...enemies].sort((a, b) => b.hp - a.hp)[0] ?? primaryTarget;
        this.dealDamage(
          caster,
          beefiest,
          (290 * starAbilityMult + apBonus * 1.5) * overtimeMult,
          'magic'
        );
        beefiest.stunTimer = Math.max(beefiest.stunTimer, 1.5);
        emitVfx('arcane', beefiest.row, beefiest.col, 1.3);
        break;
      }
      case 'tengu': {
        const dmg = (caster.ad * 1.7 + apBonus * 1.1) * overtimeMult;
        for (const e of enemies) {
          if (chebyshevDist(caster.row, caster.col, e.row, e.col) <= 1) {
            this.dealDamage(caster, e, dmg, 'physical');
          }
        }
        this.dashNearTarget(caster, primaryTarget);
        emitVfx('dash', caster.row, caster.col, 1.6);
        break;
      }
      case 'athena': {
        const shieldTargets = [...allies]
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)
          .slice(0, 3);
        for (const a of shieldTargets) {
          this.applyShield(caster, a, 240 * starAbilityMult + apBonus * 1.2);
        }
        for (const e of enemies) {
          if (chebyshevDist(caster.row, caster.col, e.row, e.col) <= 1) {
            this.dealDamage(caster, e, (120 * starAbilityMult + apBonus) * overtimeMult, 'magic');
          }
        }
        emitVfx('shield', caster.row, caster.col, 1.8);
        break;
      }
      case 'thor': {
        const chainTargets = [
          primaryTarget,
          ...enemies
            .filter((e) => e.instanceId !== primaryTarget.instanceId)
            .sort(
              (a, b) =>
                chebyshevDist(primaryTarget.row, primaryTarget.col, a.row, a.col) -
                chebyshevDist(primaryTarget.row, primaryTarget.col, b.row, b.col)
            )
            .slice(0, 3),
        ];
        const dmg = (250 * starAbilityMult + apBonus * 1.4) * overtimeMult;
        for (const t of chainTargets) {
          this.dealDamage(caster, t, dmg, 'magic');
        }
        primaryTarget.stunTimer = Math.max(primaryTarget.stunTimer, 1.5);
        emitVfx('lightning', primaryTarget.row, primaryTarget.col, 2.0);
        break;
      }
      case 'amaterasu': {
        const healAmt = 230 * starAbilityMult + apBonus * 1.4;
        const dmgAmt = (240 * starAbilityMult + apBonus * 1.4) * overtimeMult;
        for (const a of allies) {
          if (chebyshevDist(caster.row, caster.col, a.row, a.col) <= 2) {
            this.applyHeal(caster, a, healAmt);
          }
        }
        for (const e of enemies) {
          if (chebyshevDist(caster.row, caster.col, e.row, e.col) <= 2) {
            this.dealDamage(caster, e, dmgAmt, 'magic');
          }
        }
        emitVfx('solar', caster.row, caster.col, 2.3);
        break;
      }
      case 'ra': {
        const dmg = (310 * starAbilityMult + apBonus * 1.6) * overtimeMult;
        for (const e of enemies) {
          if (chebyshevDist(primaryTarget.row, primaryTarget.col, e.row, e.col) <= 2) {
            this.dealDamage(caster, e, dmg, 'magic');
          }
        }
        emitVfx('solar', primaryTarget.row, primaryTarget.col, 2.2);
        break;
      }
      case 'zeus': {
        const dmg = (260 * starAbilityMult + apBonus * 1.5) * overtimeMult;
        for (let i = 0; i < 4; i++) {
          const living = this.units.filter((u) => u.alive && u.team !== caster.team);
          if (living.length === 0) break;
          const pick = living[Math.floor(this.rng() * living.length) % living.length];
          this.dealDamage(caster, pick, dmg, 'magic');
          pick.stunTimer = Math.max(pick.stunTimer, 1.0);
          emitVfx('lightning', pick.row, pick.col, 1.2);
        }
        break;
      }
      case 'orochi': {
        const dmg = caster.ad * 2.2 * overtimeMult;
        for (const e of enemies) {
          if (chebyshevDist(caster.row, caster.col, e.row, e.col) <= 2) {
            this.dealDamage(caster, e, dmg, 'physical');
          }
        }
        this.spawnSerpent(caster);
        emitVfx('summon', caster.row, caster.col, 2.0);
        break;
      }
      default:
        break;
    }
  }

  private dashNearTarget(caster: CombatUnitState, target: CombatUnitState): void {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = target.row + dr;
      const nc = target.col + dc;
      if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue;
      if (!this.isCellOccupied(nr, nc, caster.instanceId)) {
        caster.row = nr;
        caster.col = nc;
        return;
      }
    }
  }

  private spawnSerpent(caster: CombatUnitState): void {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
    let spawnRow = -1;
    let spawnCol = -1;
    for (const [dr, dc] of dirs) {
      const nr = caster.row + dr;
      const nc = caster.col + dc;
      if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue;
      if (!this.isCellOccupied(nr, nc)) {
        spawnRow = nr;
        spawnCol = nc;
        break;
      }
    }
    if (spawnRow === -1) return;

    this.summonCounter++;
    const traits = caster.team === 'player' ? this.playerTraits : this.enemyTraits;
    const spawn = this.createCombatUnit(
      `summon_${caster.instanceId}_${this.summonCounter}`,
      'serpent_spawn',
      caster.team,
      caster.star,
      spawnRow,
      spawnCol,
      [],
      traits,
      [],
      false
    );
    this.units.push(spawn);
    this.events.push({ type: 'summon', unit: spawn });
  }

  private checkWinCondition(): void {
    if (this.status !== 'RUNNING') return;
    const alivePlayers = this.units.filter((u) => u.alive && u.team === 'player').length;
    const aliveEnemies = this.units.filter((u) => u.alive && u.team === 'enemy').length;
    if (aliveEnemies === 0 && alivePlayers > 0) {
      this.finishCombat('player');
    } else if (alivePlayers === 0) {
      this.finishCombat('enemy');
    }
  }

  private finishCombat(winner: 'player' | 'enemy'): void {
    this.status = winner === 'player' ? 'PLAYER_WIN' : 'ENEMY_WIN';
    const survivingPlayerCount = this.units.filter((u) => u.alive && u.team === 'player').length;
    const survivingEnemyCount = this.units.filter((u) => u.alive && u.team === 'enemy').length;
    this.result = {
      winner,
      survivingPlayerCount,
      survivingEnemyCount,
      durationSec: Number(this.elapsedSec.toFixed(1)),
    };
  }
}
