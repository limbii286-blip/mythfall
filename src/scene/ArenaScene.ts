import * as THREE from 'three';
import { calculateInterest } from '../data/economy';
import {
  BENCH_SIZE,
  BOARD_COLS,
  BOARD_ROWS,
  CombatEvent,
  GameState,
  ItemId,
  PLAYER_MIN_ROW,
  SlotRef,
} from '../data/types';
import { UNIT_DEFS } from '../data/units';
import { CELL_SIZE, boardToWorld } from '../engine/combat';
import { GameManager } from '../engine/gameManager';
import { computeUnitStats } from '../engine/stats';
import { AvatarMesh } from './AvatarMesh';
import { UnitVisualHandle, createUnitVisual } from './UnitMeshFactory';
import { VfxManager } from './VfxManager';

export interface ProjectedUnitOverlay {
  instanceId: string;
  unitId: string;
  name: string;
  team: 'player' | 'enemy';
  star: 1 | 2 | 3;
  screenX: number;
  screenY: number;
  hp: number;
  maxHp: number;
  shield: number;
  mana: number;
  maxMana: number;
  items: ItemId[];
  isSelected: boolean;
  isBench: boolean;
}

export interface FloatingTextEvent {
  id: string;
  screenX: number;
  screenY: number;
  text: string;
  color: string;
}

export interface ArenaCallbacks {
  onSelectUnit: (instanceId: string | null, isEnemy?: boolean) => void;
  onEquipAttempt: (unitInstanceId: string) => void;
  onCancelSelection: () => void;
  onOverlaysFrame: (
    overlays: ProjectedUnitOverlay[],
    floatingTexts: FloatingTextEvent[]
  ) => void;
  onCombatEvent?: (event: CombatEvent) => void;
}

interface TileUserData {
  kind: 'board' | 'bench' | 'deck';
  row?: number;
  col?: number;
  benchIndex?: number;
}

export function benchToWorld(index: number): { x: number; z: number } {
  const spacing = 1.24;
  const x = (index - (BENCH_SIZE - 1) / 2) * spacing;
  const z = (BOARD_ROWS / 2) * CELL_SIZE + 1.05;
  return { x, z };
}

export class ArenaScene {
  private container: HTMLElement;
  private manager: GameManager;
  private callbacks: ArenaCallbacks;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private resizeObserver: ResizeObserver;
  private rafId: number | null = null;
  private lastTime = performance.now();

  private boardTiles: THREE.Mesh[][] = [];
  private benchTiles: THREE.Mesh[] = [];
  private interestOrbs: THREE.Mesh[] = [];
  private deckMesh!: THREE.Mesh;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  private avatar: AvatarMesh;
  private vfx: VfxManager;
  private unitVisuals = new Map<string, UnitVisualHandle>();
  private visualSignatures = new Map<string, string>();

  private selectedUnitId: string | null = null;
  private equipModeActive = false;
  private hoveredTile: TileUserData | null = null;
  private hoverRing: THREE.Mesh;

  // Drag state
  private pointerDownPos: { x: number; y: number } | null = null;
  private draggingUnitId: string | null = null;
  private isDragging = false;
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4);
  private dragIntersect = new THREE.Vector3();

  private floatIdCounter = 1;
  private disposed = false;

  constructor(container: HTMLElement, manager: GameManager, callbacks: ArenaCallbacks) {
    this.container = container;
    this.manager = manager;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090b16');
    this.scene.fog = new THREE.FogExp2('#090b16', 0.022);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    this.camera.position.set(0, 12.8, 12.6);
    this.camera.lookAt(0, 0, 1.1);

    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      throw new Error('WebGL could not be initialized. Please enable hardware acceleration or use a WebGL-capable browser.');
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.setupLighting();
    this.buildCosmicEnvironment();
    this.buildBoardAndBench();

    this.hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.58, 24),
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.hoverRing.rotation.x = -Math.PI / 2;
    this.hoverRing.position.y = 0.06;
    this.hoverRing.visible = false;
    this.scene.add(this.hoverRing);

    this.avatar = new AvatarMesh(this.scene);
    this.vfx = new VfxManager(this.scene);

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.loop(performance.now());
  }

  public setSelection(unitId: string | null, equipMode: boolean): void {
    this.selectedUnitId = unitId;
    this.equipModeActive = equipMode;
  }

  public triggerUpgradeVfx(instanceId: string): void {
    const vis = this.unitVisuals.get(instanceId);
    if (vis) {
      this.vfx.spawnPillar(vis.group.position.x, vis.group.position.z, '#fde047', 0.65);
      this.vfx.spawnRing(vis.group.position.x, vis.group.position.z, '#fbbf24', 1.8, 0.55);
    }
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight('#c7d2fe', '#1e1b4b', 0.95);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight('#fffbeb', 1.4);
    dir.position.set(7, 14, 9);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 32;
    const d = 10;
    dir.shadow.camera.left = -d;
    dir.shadow.camera.right = d;
    dir.shadow.camera.top = d;
    dir.shadow.camera.bottom = -d;
    this.scene.add(dir);

    const rim = new THREE.PointLight('#6366f1', 1.1, 26);
    rim.position.set(-7, 5, -7);
    this.scene.add(rim);
  }

  private buildCosmicEnvironment(): void {
    // Starfield
    const starCount = 420;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 24 - 2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({ color: '#cbd5e1', size: 0.14, transparent: true, opacity: 0.75 });
    this.scene.add(new THREE.Points(starGeo, starMat));

    // Octagonal Celestial Sanctum deck
    const deckGeo = new THREE.CylinderGeometry(8.2, 8.6, 0.5, 8);
    const deckMat = new THREE.MeshStandardMaterial({
      color: '#13162b',
      roughness: 0.7,
      metalness: 0.25,
    });
    this.deckMesh = new THREE.Mesh(deckGeo, deckMat);
    this.deckMesh.position.set(0, -0.26, 0.5);
    this.deckMesh.receiveShadow = true;
    this.deckMesh.userData = { kind: 'deck' } satisfies TileUserData;
    this.scene.add(this.deckMesh);

    // Golden outer trim ring
    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(8.25, 0.08, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.7, roughness: 0.3 })
    );
    trim.rotation.x = Math.PI / 2;
    trim.rotation.z = Math.PI / 8;
    trim.position.set(0, 0.0, 0.5);
    this.scene.add(trim);

    // 4 Corner runic pillars
    const pillarGeo = new THREE.CylinderGeometry(0.28, 0.36, 2.2, 6);
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.4 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });
    const corners: [number, number][] = [
      [-6.2, -5.2],
      [6.2, -5.2],
      [-6.2, 6.2],
      [6.2, 6.2],
    ];
    for (const [cx, cz] of corners) {
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(cx, 1.1, cz);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), crystalMat);
      crystal.position.set(cx, 2.55, cz);
      this.scene.add(p, crystal);
    }

    // 5 Gold Interest Orbs on left deck edge
    const pedGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.35, 8);
    const pedMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.4 });
    const orbGeo = new THREE.SphereGeometry(0.16, 12, 10);
    for (let i = 0; i < 5; i++) {
      const ox = -5.2;
      const oz = 3.2 - i * 1.4;
      const ped = new THREE.Mesh(pedGeo, pedMat);
      ped.position.set(ox, 0.17, oz);
      const orbMat = new THREE.MeshStandardMaterial({
        color: '#475569',
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0,
        roughness: 0.25,
        metalness: 0.7,
      });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set(ox, 0.52, oz);
      this.scene.add(ped, orb);
      this.interestOrbs.push(orb);
    }
  }

  private buildBoardAndBench(): void {
    const tileGeo = new THREE.BoxGeometry(CELL_SIZE * 0.92, 0.1, CELL_SIZE * 0.92);

    for (let r = 0; r < BOARD_ROWS; r++) {
      const rowArr: THREE.Mesh[] = [];
      for (let c = 0; c < BOARD_COLS; c++) {
        const isPlayerSide = r >= PLAYER_MIN_ROW;
        const checker = (r + c) % 2 === 0;
        const baseColor = isPlayerSide
          ? checker
            ? '#1e2547'
            : '#262f59'
          : checker
          ? '#24182a'
          : '#2f1e36';

        const tileMat = new THREE.MeshStandardMaterial({
          color: baseColor,
          roughness: 0.55,
          metalness: 0.2,
        });
        const tile = new THREE.Mesh(tileGeo, tileMat);
        const { x, z } = boardToWorld(r, c);
        tile.position.set(x, -0.04, z);
        tile.receiveShadow = true;
        tile.userData = { kind: 'board', row: r, col: c } satisfies TileUserData;
        this.scene.add(tile);
        rowArr.push(tile);
      }
      this.boardTiles.push(rowArr);
    }

    // Center divider line
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD_COLS * CELL_SIZE, 0.03, 0.06),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.55 })
    );
    divider.position.set(0, 0.02, 0);
    this.scene.add(divider);

    // 7 Bench Pedestals
    const benchGeo = new THREE.CylinderGeometry(0.5, 0.54, 0.12, 8);
    for (let i = 0; i < BENCH_SIZE; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: '#1b223d',
        roughness: 0.45,
        metalness: 0.35,
      });
      const ped = new THREE.Mesh(benchGeo, mat);
      const { x, z } = benchToWorld(i);
      ped.position.set(x, -0.02, z);
      ped.receiveShadow = true;
      ped.userData = { kind: 'bench', benchIndex: i } satisfies TileUserData;
      this.scene.add(ped);
      this.benchTiles.push(ped);
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('contextmenu', this.onContextMenu);
  }

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
    if (this.equipModeActive || this.selectedUnitId) {
      this.callbacks.onCancelSelection();
      return;
    }
    const hit = this.raycastFloor(e.clientX, e.clientY);
    if (hit) {
      this.avatar.moveTo(hit.point.x, hit.point.z);
    }
  };

  private updateNdc(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private raycastFloor(clientX: number, clientY: number): THREE.Intersection | null {
    this.updateNdc(clientX, clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const targets: THREE.Object3D[] = [
      ...this.boardTiles.flat(),
      ...this.benchTiles,
      this.deckMesh,
    ];
    const hits = this.raycaster.intersectObjects(targets, false);
    return hits.length > 0 ? hits[0] : null;
  }

  private findUnitAtTile(data: TileUserData): { instanceId: string; isEnemy: boolean } | null {
    const state = this.manager.getState();
    if (state.phase === 'COMBAT' && this.manager.combatSim) {
      if (data.kind === 'board' && data.row !== undefined && data.col !== undefined) {
        const cu = this.manager.combatSim.units.find(
          (u) => u.alive && u.row === data.row && u.col === data.col
        );
        if (cu) return { instanceId: cu.instanceId, isEnemy: cu.team === 'enemy' };
      }
      if (data.kind === 'bench' && data.benchIndex !== undefined) {
        const bu = state.units.find(
          (u) => u.slot.type === 'bench' && u.slot.index === data.benchIndex
        );
        if (bu) return { instanceId: bu.instanceId, isEnemy: false };
      }
      return null;
    }

    if (data.kind === 'board' && data.row !== undefined && data.col !== undefined) {
      const ou = state.units.find(
        (u) => u.slot.type === 'board' && u.slot.row === data.row && u.slot.col === data.col
      );
      if (ou) return { instanceId: ou.instanceId, isEnemy: false };
      // Check enemy preview units
      const roundDef = this.manager.getCurrentRoundDef();
      const idx = roundDef.enemyUnits.findIndex(
        (e) => e.row === data.row && e.col === data.col
      );
      if (idx !== -1) {
        return { instanceId: `preview_enemy_${idx}`, isEnemy: true };
      }
    } else if (data.kind === 'bench' && data.benchIndex !== undefined) {
      const bu = state.units.find(
        (u) => u.slot.type === 'bench' && u.slot.index === data.benchIndex
      );
      if (bu) return { instanceId: bu.instanceId, isEnemy: false };
    }
    return null;
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.isDragging = false;
    this.draggingUnitId = null;

    const hit = this.raycastFloor(e.clientX, e.clientY);
    if (!hit) return;
    const data = hit.object.userData as TileUserData;

    if (this.manager.getState().phase === 'PREP' && (data.kind === 'board' || data.kind === 'bench')) {
      const found = this.findUnitAtTile(data);
      if (found && !found.isEnemy && !this.equipModeActive) {
        this.draggingUnitId = found.instanceId;
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    const hit = this.raycastFloor(e.clientX, e.clientY);
    if (hit) {
      const data = hit.object.userData as TileUserData;
      this.hoveredTile = data;
      if (data.kind === 'board' || data.kind === 'bench') {
        this.hoverRing.visible = true;
        this.hoverRing.position.set(hit.object.position.x, 0.06, hit.object.position.z);
      } else {
        this.hoverRing.visible = false;
      }
    } else {
      this.hoveredTile = null;
      this.hoverRing.visible = false;
    }

    if (this.pointerDownPos && this.draggingUnitId) {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) {
        this.isDragging = true;
      }
      if (this.isDragging) {
        this.updateNdc(e.clientX, e.clientY);
        this.raycaster.setFromCamera(this.pointerNdc, this.camera);
        if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragIntersect)) {
          const vis = this.unitVisuals.get(this.draggingUnitId);
          if (vis) {
            vis.group.position.set(this.dragIntersect.x, 0.45, this.dragIntersect.z);
          }
        }
      }
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.button !== 0) return;

    const hit = this.raycastFloor(e.clientX, e.clientY);
    const data = hit ? (hit.object.userData as TileUserData) : null;

    // Handle drag drop
    if (this.isDragging && this.draggingUnitId && data) {
      const slot = this.tileToSlot(data);
      if (slot) {
        this.manager.moveUnit(this.draggingUnitId, slot);
        this.callbacks.onSelectUnit(this.draggingUnitId, false);
      }
      this.resetDrag();
      return;
    }

    this.resetDrag();
    if (!data || !hit) return;

    // Clicking outer deck moves avatar
    if (data.kind === 'deck') {
      if (this.equipModeActive) {
        this.callbacks.onCancelSelection();
      } else {
        this.avatar.moveTo(hit.point.x, hit.point.z);
      }
      return;
    }

    const found = this.findUnitAtTile(data);

    // Item equip mode
    if (this.equipModeActive) {
      if (found && !found.isEnemy) {
        this.callbacks.onEquipAttempt(found.instanceId);
      } else {
        this.callbacks.onCancelSelection();
      }
      return;
    }

    // If a unit is already selected during PREP and user clicks a valid player tile/bench, move/swap it!
    const state = this.manager.getState();
    if (
      state.phase === 'PREP' &&
      this.selectedUnitId &&
      !this.selectedUnitId.startsWith('preview_enemy_') &&
      (!found || !found.isEnemy)
    ) {
      const targetSlot = this.tileToSlot(data);
      if (targetSlot) {
        if (found && found.instanceId === this.selectedUnitId) {
          this.callbacks.onSelectUnit(found.instanceId, false);
          return;
        }
        if (data.kind === 'bench' || (data.kind === 'board' && (data.row ?? 0) >= PLAYER_MIN_ROW)) {
          this.manager.moveUnit(this.selectedUnitId, targetSlot);
          this.callbacks.onSelectUnit(found ? found.instanceId : null, false);
          return;
        }
      }
    }

    if (found) {
      this.callbacks.onSelectUnit(found.instanceId, found.isEnemy);
    } else {
      this.callbacks.onSelectUnit(null, false);
    }
  };

  private tileToSlot(data: TileUserData): SlotRef | null {
    if (data.kind === 'board' && data.row !== undefined && data.col !== undefined) {
      return { type: 'board', row: data.row, col: data.col };
    }
    if (data.kind === 'bench' && data.benchIndex !== undefined) {
      return { type: 'bench', index: data.benchIndex };
    }
    return null;
  }

  private resetDrag(): void {
    this.pointerDownPos = null;
    this.draggingUnitId = null;
    this.isDragging = false;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.manager.tick(dt);
    this.avatar.update(dt);
    this.vfx.update(dt);

    const state = this.manager.getState();
    this.updateTileHighlights(state);

    const floatingTexts: FloatingTextEvent[] = [];
    if (this.manager.combatSim) {
      const events = this.manager.combatSim.drainEvents();
      for (const ev of events) {
        this.processCombatEvent(ev, floatingTexts);
        this.callbacks.onCombatEvent?.(ev);
      }
    }

    const overlays = this.syncAndProjectUnits(state, dt);
    this.callbacks.onOverlaysFrame(overlays, floatingTexts);

    this.renderer.render(this.scene, this.camera);
  };

  private updateTileHighlights(state: GameState): void {
    const isPrep = state.phase === 'PREP';

    // Update 3D Interest Orbs
    const interest = calculateInterest(state.gold);
    for (let i = 0; i < this.interestOrbs.length; i++) {
      const orb = this.interestOrbs[i];
      const mat = orb.material as THREE.MeshStandardMaterial;
      if (i < interest) {
        mat.color.set('#fde047');
        mat.emissive.set('#f59e0b');
        mat.emissiveIntensity = 0.85;
      } else {
        mat.color.set('#334155');
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
      }
    }

    // Compute selected unit attack range preview on board
    let rangeOrigin: { row: number; col: number; range: number } | null = null;
    if (isPrep && this.selectedUnitId) {
      const sel = state.units.find((u) => u.instanceId === this.selectedUnitId);
      if (sel && sel.slot.type === 'board') {
        const stats = computeUnitStats({
          unitId: sel.unitId,
          star: sel.star,
          items: sel.items,
          activeTraits: state.activeTraits,
          augments: state.augments,
          isFrontline: sel.slot.row === 3 || sel.slot.row === 4,
        });
        rangeOrigin = {
          row: sel.slot.row,
          col: sel.slot.col,
          range: stats.range || UNIT_DEFS[sel.unitId]?.range || 1,
        };
      }
    }

    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        const tile = this.boardTiles[r][c];
        const mat = tile.material as THREE.MeshStandardMaterial;
        const isPlayer = r >= PLAYER_MIN_ROW;
        const isHovered =
          this.hoveredTile?.kind === 'board' &&
          this.hoveredTile.row === r &&
          this.hoveredTile.col === c;
        const inRange =
          rangeOrigin !== null &&
          Math.max(Math.abs(r - rangeOrigin.row), Math.abs(c - rangeOrigin.col)) <= rangeOrigin.range;

        if (isHovered && isPrep && isPlayer) {
          mat.emissive.set('#f59e0b');
          mat.emissiveIntensity = 0.42;
        } else if (inRange) {
          mat.emissive.set('#0ea5e9');
          mat.emissiveIntensity = 0.28;
        } else if (isPrep && isPlayer) {
          mat.emissive.set('#312e81');
          mat.emissiveIntensity = 0.2;
        } else {
          mat.emissive.set('#000000');
          mat.emissiveIntensity = 0;
        }
      }
    }
  }

  private processCombatEvent(ev: CombatEvent, floatingTexts: FloatingTextEvent[]): void {
    if (ev.type === 'attack') {
      const atkVis = this.unitVisuals.get(ev.attackerId);
      const tgtVis = this.unitVisuals.get(ev.targetId);
      if (atkVis) atkVis.attackAnimTimer = 0.18;
      if (ev.isRanged && atkVis && tgtVis) {
        const from = atkVis.group.position.clone().add(new THREE.Vector3(0, 0.75, 0));
        const to = tgtVis.group.position.clone().add(new THREE.Vector3(0, 0.7, 0));
        this.vfx.spawnProjectile(from, to, ev.color);
      }
    } else if (ev.type === 'damage') {
      const vis = this.unitVisuals.get(ev.targetId);
      if (vis) {
        vis.hitFlashTimer = 0.14;
        const pt = this.projectWorld(vis.group.position.x, vis.headHeight + 0.2, vis.group.position.z);
        floatingTexts.push({
          id: `ft_${this.floatIdCounter++}`,
          screenX: pt.x + (Math.random() - 0.5) * 18,
          screenY: pt.y,
          text: `-${ev.amount}`,
          color: ev.kind === 'magic' ? '#c084fc' : ev.kind === 'true' ? '#fef08a' : '#f87171',
        });
      }
    } else if (ev.type === 'heal') {
      const vis = this.unitVisuals.get(ev.targetId);
      if (vis) {
        const pt = this.projectWorld(vis.group.position.x, vis.headHeight + 0.25, vis.group.position.z);
        floatingTexts.push({
          id: `ft_${this.floatIdCounter++}`,
          screenX: pt.x,
          screenY: pt.y,
          text: `+${ev.amount}`,
          color: '#4ade80',
        });
      }
    } else if (ev.type === 'ability') {
      const casterVis = this.unitVisuals.get(ev.casterId);
      if (casterVis) casterVis.castAnimTimer = 0.3;
      const toPos = boardToWorld(ev.toRow, ev.toCol);
      if (ev.vfxKind === 'lightning') {
        this.vfx.spawnPillar(toPos.x, toPos.z, ev.color, 0.38);
      }
      this.vfx.spawnRing(toPos.x, toPos.z, ev.color, ev.radius ?? 1.4, 0.45);
    }
  }

  private ensureVisual(
    key: string,
    unitId: string,
    team: 'player' | 'enemy',
    star: 1 | 2 | 3
  ): UnitVisualHandle {
    const sig = `${unitId}_${team}_${star}`;
    const existing = this.unitVisuals.get(key);
    if (existing && this.visualSignatures.get(key) === sig) {
      return existing;
    }
    if (existing) {
      this.scene.remove(existing.group);
    }
    const created = createUnitVisual(unitId, team, star);
    this.scene.add(created.group);
    this.unitVisuals.set(key, created);
    this.visualSignatures.set(key, sig);
    return created;
  }

  private syncAndProjectUnits(state: GameState, dt: number): ProjectedUnitOverlay[] {
    const activeKeys = new Set<string>();
    const overlays: ProjectedUnitOverlay[] = [];

    const isCombat = (state.phase === 'COMBAT' || state.phase === 'ROUND_END') && this.manager.combatSim;

    if (isCombat && this.manager.combatSim) {
      // Combat board units
      for (const cu of this.manager.combatSim.units) {
        if (!cu.alive) continue;
        activeKeys.add(cu.instanceId);
        const vis = this.ensureVisual(cu.instanceId, cu.unitId, cu.team, cu.star);
        vis.group.position.set(cu.x, 0, cu.z);
        vis.group.rotation.y = cu.facingYaw;
        this.animateVisual(vis, dt);

        const pt = this.projectWorld(cu.x, vis.headHeight + 0.15, cu.z);
        overlays.push({
          instanceId: cu.instanceId,
          unitId: cu.unitId,
          name: cu.name,
          team: cu.team,
          star: cu.star,
          screenX: pt.x,
          screenY: pt.y,
          hp: cu.hp,
          maxHp: cu.maxHp,
          shield: cu.shield,
          mana: cu.mana,
          maxMana: cu.maxMana,
          items: cu.items,
          isSelected: this.selectedUnitId === cu.instanceId,
          isBench: false,
        });
      }

      // Bench units remain visible on bench during combat
      for (const bu of state.units) {
        if (bu.slot.type !== 'bench') continue;
        activeKeys.add(bu.instanceId);
        const vis = this.ensureVisual(bu.instanceId, bu.unitId, 'player', bu.star);
        const pos = benchToWorld(bu.slot.index);
        vis.group.position.set(pos.x, 0, pos.z);
        vis.group.rotation.y = Math.PI;
        this.animateVisual(vis, dt);

        const pt = this.projectWorld(pos.x, vis.headHeight + 0.15, pos.z);
        overlays.push({
          instanceId: bu.instanceId,
          unitId: bu.unitId,
          name: '',
          team: 'player',
          star: bu.star,
          screenX: pt.x,
          screenY: pt.y,
          hp: 100,
          maxHp: 100,
          shield: 0,
          mana: 0,
          maxMana: 100,
          items: bu.items,
          isSelected: this.selectedUnitId === bu.instanceId,
          isBench: true,
        });
      }
    } else {
      // Prep / Augment phase: show player units + preview enemy formation
      for (const u of state.units) {
        activeKeys.add(u.instanceId);
        const vis = this.ensureVisual(u.instanceId, u.unitId, 'player', u.star);
        const pos =
          u.slot.type === 'board'
            ? boardToWorld(u.slot.row, u.slot.col)
            : benchToWorld(u.slot.index);

        if (!(this.isDragging && this.draggingUnitId === u.instanceId)) {
          vis.group.position.set(pos.x, 0, pos.z);
        }
        vis.group.rotation.y = Math.PI;
        this.animateVisual(vis, dt);

        const pt = this.projectWorld(
          vis.group.position.x,
          vis.headHeight + 0.15,
          vis.group.position.z
        );
        overlays.push({
          instanceId: u.instanceId,
          unitId: u.unitId,
          name: '',
          team: 'player',
          star: u.star,
          screenX: pt.x,
          screenY: pt.y,
          hp: 100,
          maxHp: 100,
          shield: 0,
          mana: 0,
          maxMana: 100,
          items: u.items,
          isSelected: this.selectedUnitId === u.instanceId,
          isBench: u.slot.type === 'bench',
        });
      }

      const roundDef = this.manager.getCurrentRoundDef();
      roundDef.enemyUnits.forEach((eu, idx) => {
        const key = `preview_enemy_${idx}`;
        activeKeys.add(key);
        const vis = this.ensureVisual(key, eu.unitId, 'enemy', eu.star);
        const pos = boardToWorld(eu.row, eu.col);
        vis.group.position.set(pos.x, 0, pos.z);
        vis.group.rotation.y = 0;
        this.animateVisual(vis, dt);

        const pt = this.projectWorld(pos.x, vis.headHeight + 0.15, pos.z);
        overlays.push({
          instanceId: key,
          unitId: eu.unitId,
          name: '',
          team: 'enemy',
          star: eu.star,
          screenX: pt.x,
          screenY: pt.y,
          hp: 100,
          maxHp: 100,
          shield: 0,
          mana: 0,
          maxMana: 100,
          items: eu.items ?? [],
          isSelected: this.selectedUnitId === key,
          isBench: false,
        });
      });
    }

    // Remove stale visuals
    for (const [key, vis] of this.unitVisuals.entries()) {
      if (!activeKeys.has(key)) {
        this.scene.remove(vis.group);
        this.unitVisuals.delete(key);
        this.visualSignatures.delete(key);
      }
    }

    return overlays;
  }

  private animateVisual(vis: UnitVisualHandle, dt: number): void {
    if (vis.attackAnimTimer > 0) {
      vis.attackAnimTimer = Math.max(0, vis.attackAnimTimer - dt);
      const t = vis.attackAnimTimer / 0.18;
      vis.bodyGroup.position.z = Math.sin(t * Math.PI) * 0.25;
    } else {
      vis.bodyGroup.position.z = 0;
    }

    if (vis.castAnimTimer > 0) {
      vis.castAnimTimer = Math.max(0, vis.castAnimTimer - dt);
      const t = vis.castAnimTimer / 0.3;
      vis.bodyGroup.position.y = Math.sin(t * Math.PI) * 0.28;
    } else {
      vis.bodyGroup.position.y = 0;
    }

    if (vis.hitFlashTimer > 0) {
      vis.hitFlashTimer = Math.max(0, vis.hitFlashTimer - dt);
      vis.baseRing.scale.setScalar(1.12);
    } else {
      vis.baseRing.scale.setScalar(1.0);
    }
  }

  private projectWorld(x: number, y: number, z: number): { x: number; y: number } {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    return {
      x: (v.x * 0.5 + 0.5) * width,
      y: (-v.y * 0.5 + 0.5) * height,
    };
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    this.vfx.clear();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
