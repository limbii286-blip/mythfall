import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from './audio/sfx';
import { AugmentId, GameMode, ItemId } from './data/types';
import { GameManager } from './engine/gameManager';
import { ArenaScene, FloatingTextEvent, ProjectedUnitOverlay } from './scene/ArenaScene';
import { ArmoryModal } from './ui/ArmoryModal';
import { AugmentModal } from './ui/AugmentModal';
import { BattleMeter } from './ui/BattleMeter';
import { HelpModal } from './ui/HelpModal';
import { ItemInventory } from './ui/ItemInventory';
import { MatchEndModal } from './ui/MatchEndModal';
import { RecipeModal } from './ui/RecipeModal';
import { ShopDock } from './ui/ShopDock';
import { TitleScreen } from './ui/TitleScreen';
import { ToastFeed } from './ui/ToastFeed';
import { TopBar } from './ui/TopBar';
import { TraitPanel } from './ui/TraitPanel';
import { UnitInspector } from './ui/UnitInspector';
import { UnitOverlays } from './ui/UnitOverlays';

export function App() {
  const manager = useMemo(() => new GameManager(), []);
  const [gameState, setGameState] = useState(() => manager.getState());
  const [showTitle, setShowTitle] = useState(true);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [selectedIsEnemy, setSelectedIsEnemy] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ItemId | null>(null);
  const [muted, setMuted] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [recipesOpen, setRecipesOpen] = useState(false);

  const [overlays, setOverlays] = useState<ProjectedUnitOverlay[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingTextEvent[]>([]);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ArenaScene | null>(null);
  const selectedItemRef = useRef<ItemId | null>(null);
  selectedItemRef.current = selectedItem;

  useEffect(() => {
    const unsub = manager.subscribe((next) => {
      setGameState(next);
    });
    return () => {
      unsub();
    };
  }, [manager]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const arena = new ArenaScene(el, manager, {
      onSelectUnit: (instanceId, isEnemy = false) => {
        setSelectedUnitId(instanceId);
        setSelectedIsEnemy(isEnemy);
      },
      onEquipAttempt: (unitInstanceId) => {
        const item = selectedItemRef.current;
        if (item) {
          const res = manager.equipItem(item, unitInstanceId);
          if (res.ok) {
            if (res.upgraded) sfx.playUpgrade();
            else sfx.playPlace();
            setSelectedItem(null);
            setSelectedUnitId(unitInstanceId);
            setSelectedIsEnemy(false);
          }
        }
      },
      onCancelSelection: () => {
        setSelectedItem(null);
        setSelectedUnitId(null);
        setSelectedIsEnemy(false);
      },
      onOverlaysFrame: (nextOverlays, newFloats) => {
        setOverlays(nextOverlays);
        if (newFloats.length > 0) {
          setFloatingTexts((prev) => [...prev.slice(-18), ...newFloats]);
        }
      },
      onCombatEvent: (ev) => {
        if (ev.type === 'attack') {
          sfx.playHit();
        }
      },
    });
    sceneRef.current = arena;

    return () => {
      arena.dispose();
      sceneRef.current = null;
    };
  }, [manager]);

  useEffect(() => {
    sceneRef.current?.setSelection(selectedUnitId, selectedItem !== null);
  }, [selectedUnitId, selectedItem]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showTitle) return;
      const key = e.key.toLowerCase();
      if (e.key === 'Escape') {
        setSelectedItem(null);
        setSelectedUnitId(null);
        setHelpOpen(false);
        setRecipesOpen(false);
        return;
      }
      if (helpOpen || recipesOpen) return;

      if (key === 'd') {
        manager.rerollShop();
      } else if (key === 'f') {
        manager.buyXp();
      } else if (key === 'l') {
        manager.toggleShopLock();
      } else if (key === 'e' && selectedUnitId && !selectedIsEnemy) {
        const res = manager.sellUnit(selectedUnitId);
        if (res.ok) setSelectedUnitId(null);
      } else if (e.code === 'Space' && manager.getState().phase === 'PREP') {
        e.preventDefault();
        const res = manager.startCombat();
        if (res.ok) {
          setSelectedItem(null);
          sfx.playCombatStart();
        }
      } else if (key === '1') {
        manager.setCombatSpeed(1);
      } else if (key === '2') {
        manager.setCombatSpeed(2);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [manager, showTitle, helpOpen, recipesOpen, selectedUnitId, selectedIsEnemy]);

  // Auto-clear old floating damage texts
  useEffect(() => {
    if (floatingTexts.length === 0) return;
    const timer = setTimeout(() => {
      setFloatingTexts((prev) => prev.slice(Math.max(0, prev.length - 8)));
    }, 850);
    return () => clearTimeout(timer);
  }, [floatingTexts]);

  const roundDef = manager.getCurrentRoundDef();
  const deployedCount = manager.getDeployedUnits().length;
  const teamLimit = manager.getTeamLimit();
  const rerollCost = manager.getRerollCost();

  const handleStartMatch = (mode: GameMode) => {
    setSelectedItem(null);
    setSelectedUnitId(null);
    setFloatingTexts([]);
    manager.startNewGame(mode);
    setShowTitle(false);
  };

  const handleBuyUnit = (slotIndex: number) => {
    const res = manager.buyUnit(slotIndex);
    if (res.ok) {
      if (res.upgraded) {
        sfx.playUpgrade();
        res.upgradedInstanceIds?.forEach((id) => sceneRef.current?.triggerUpgradeVfx(id));
      } else {
        sfx.playBuy();
      }
    }
  };

  const handleSelectAugment = (id: AugmentId) => {
    const res = manager.selectAugment(id);
    if (res.ok) sfx.playUpgrade();
  };

  const handleSelectArmory = (choiceId: string) => {
    const res = manager.selectArmoryChoice(choiceId);
    if (res.ok) sfx.playUpgrade();
  };

  const handleStartCombat = () => {
    const res = manager.startCombat();
    if (res.ok) {
      setSelectedItem(null);
      sfx.playCombatStart();
    }
  };

  const handleToggleMute = () => {
    sfx.muted = !muted;
    setMuted(!muted);
  };

  const handleRestart = () => {
    setSelectedItem(null);
    setSelectedUnitId(null);
    setFloatingTexts([]);
    manager.startNewGame(gameState.gameMode);
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {/* 3D WebGL Canvas Container */}
      <div
        ref={mountRef}
        style={{
          position: 'absolute',
          inset: 0,
          cursor: selectedItem ? 'crosshair' : 'default',
          touchAction: 'none',
        }}
      />

      {!showTitle && (
        <>
          {/* Projected Unit HP/Mana/Star/Relic Bars & Floating Numbers */}
          <UnitOverlays overlays={overlays} floatingTexts={floatingTexts} />

          {/* Top Bar */}
          <TopBar
            state={gameState}
            roundDef={roundDef}
            deployedCount={deployedCount}
            teamLimit={teamLimit}
            muted={muted}
            onStartCombat={handleStartCombat}
            onToggleSpeed={() => manager.setCombatSpeed(gameState.combatSpeed === 1 ? 2 : 1)}
            onToggleMute={handleToggleMute}
            onToggleRecipes={() => setRecipesOpen((o) => !o)}
            onToggleHelp={() => setHelpOpen((o) => !o)}
            onRestart={handleRestart}
          />

          {/* Left Sidebar Column: Traits + Relics (never overlaps TopBar or ShopDock) */}
          <div
            style={{
              position: 'absolute',
              top: 56,
              bottom: 186,
              left: 10,
              width: 200,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 8,
              pointerEvents: 'none',
              zIndex: 18,
            }}
          >
            <TraitPanel traits={gameState.activeTraits} />
            <ItemInventory
              items={gameState.itemInventory}
              selectedItem={selectedItem}
              phase={gameState.phase}
              onSelectItem={(item) => setSelectedItem(item)}
              onOpenRecipes={() => setRecipesOpen(true)}
            />
          </div>

          {/* Right Sidebar Column: Unit Inspector + Live Battle Meter */}
          <div
            style={{
              position: 'absolute',
              top: 56,
              bottom: 186,
              right: 10,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 8,
              pointerEvents: 'none',
              zIndex: 18,
            }}
          >
            <UnitInspector
              state={gameState}
              combatSim={manager.combatSim}
              selectedUnitId={selectedUnitId}
              isEnemy={selectedIsEnemy}
              onUnequipItem={(unitId, idx) => manager.unequipItem(unitId, idx)}
              onSellUnit={(unitId) => {
                const res = manager.sellUnit(unitId);
                if (res.ok) setSelectedUnitId(null);
              }}
              onClose={() => setSelectedUnitId(null)}
            />
            <BattleMeter
              combatSim={manager.combatSim}
              visible={gameState.phase === 'COMBAT' || gameState.phase === 'ROUND_END'}
            />
          </div>

          {/* Bottom Shop Dock */}
          <ShopDock
            state={gameState}
            rerollCost={rerollCost}
            selectedUnitId={!selectedIsEnemy ? selectedUnitId : null}
            onBuyUnit={handleBuyUnit}
            onReroll={() => manager.rerollShop()}
            onBuyXp={() => manager.buyXp()}
            onToggleLock={() => manager.toggleShopLock()}
            onSellSelected={() => {
              if (selectedUnitId && !selectedIsEnemy) {
                const res = manager.sellUnit(selectedUnitId);
                if (res.ok) setSelectedUnitId(null);
              }
            }}
          />

          <ToastFeed toasts={gameState.toasts} />

          {gameState.phase === 'AUGMENT' && (
            <AugmentModal
              choices={gameState.pendingAugmentChoices}
              round={gameState.round}
              onSelect={handleSelectAugment}
            />
          )}

          {gameState.phase === 'ARMORY' && (
            <ArmoryModal
              choices={gameState.pendingArmoryChoices}
              round={gameState.round}
              onSelect={handleSelectArmory}
            />
          )}

          <MatchEndModal state={gameState} onPlayAgain={handleRestart} />
        </>
      )}

      {showTitle && (
        <TitleScreen onStart={handleStartMatch} onOpenHelp={() => setHelpOpen(true)} />
      )}

      <RecipeModal open={recipesOpen} onClose={() => setRecipesOpen(false)} />
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}

export default App;
