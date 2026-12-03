import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from './audio/sfx';
import { AugmentId, ItemId } from './data/types';
import { GameManager } from './engine/gameManager';
import { ArenaScene, FloatingTextEvent, ProjectedUnitOverlay } from './scene/ArenaScene';
import { AugmentModal } from './ui/AugmentModal';
import { HelpModal } from './ui/HelpModal';
import { ItemInventory } from './ui/ItemInventory';
import { MatchEndModal } from './ui/MatchEndModal';
import { ShopDock } from './ui/ShopDock';
import { ToastFeed } from './ui/ToastFeed';
import { TopBar } from './ui/TopBar';
import { TraitPanel } from './ui/TraitPanel';
import { UnitInspector } from './ui/UnitInspector';
import { UnitOverlays } from './ui/UnitOverlays';

export function App() {
  const manager = useMemo(() => new GameManager(), []);
  const [gameState, setGameState] = useState(() => manager.getState());
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [selectedIsEnemy, setSelectedIsEnemy] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ItemId | null>(null);
  const [muted, setMuted] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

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
            sfx.playPlace();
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

  // Escape key cancels selection / equip mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedItem(null);
        setSelectedUnitId(null);
        setHelpOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  const handleBuyUnit = (slotIndex: number) => {
    const res = manager.buyUnit(slotIndex);
    if (res.ok) {
      if (res.upgraded) sfx.playUpgrade();
      else sfx.playBuy();
    }
  };

  const handleSelectAugment = (id: AugmentId) => {
    const res = manager.selectAugment(id);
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
    manager.startNewGame();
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
        }}
      />

      {/* Projected Unit HP/Mana/Star/Relic Bars & Floating Numbers */}
      <UnitOverlays overlays={overlays} floatingTexts={floatingTexts} />

      {/* 2D Management HUD */}
      <TopBar
        state={gameState}
        roundDef={roundDef}
        deployedCount={deployedCount}
        teamLimit={teamLimit}
        muted={muted}
        onStartCombat={handleStartCombat}
        onToggleSpeed={() => manager.setCombatSpeed(gameState.combatSpeed === 1 ? 2 : 1)}
        onToggleMute={handleToggleMute}
        onToggleHelp={() => setHelpOpen((o) => !o)}
        onRestart={handleRestart}
      />

      <TraitPanel traits={gameState.activeTraits} />

      <ItemInventory
        items={gameState.itemInventory}
        selectedItem={selectedItem}
        phase={gameState.phase}
        onSelectItem={(item) => setSelectedItem(item)}
      />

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

      <ShopDock
        state={gameState}
        rerollCost={rerollCost}
        selectedUnitId={!selectedIsEnemy ? selectedUnitId : null}
        onBuyUnit={handleBuyUnit}
        onReroll={() => manager.rerollShop()}
        onBuyXp={() => manager.buyXp()}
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

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <MatchEndModal state={gameState} onPlayAgain={handleRestart} />
    </div>
  );
}

export default App;
