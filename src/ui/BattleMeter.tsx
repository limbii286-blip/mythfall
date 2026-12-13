import React, { useState } from 'react';
import { CombatUnitState } from '../data/types';
import { CombatSimulator } from '../engine/combat';

interface BattleMeterProps {
  combatSim: CombatSimulator | null;
  visible: boolean;
}

type MeterTab = 'damage' | 'healing' | 'tanked';

export const BattleMeter: React.FC<BattleMeterProps> = ({ combatSim, visible }) => {
  const [tab, setTab] = useState<MeterTab>('damage');
  if (!visible || !combatSim) return null;

  const playerUnits = combatSim.units.filter((u) => u.team === 'player');
  const getVal = (u: CombatUnitState) =>
    tab === 'damage' ? u.damageDealt : tab === 'healing' ? u.healingDone : u.damageTaken;

  const sorted = [...playerUnits].sort((a, b) => getVal(b) - getVal(a));
  const maxVal = Math.max(1, ...sorted.map(getVal));

  const barColor =
    tab === 'damage' ? '#f97316' : tab === 'healing' ? '#22c55e' : '#38bdf8';

  return (
    <div
      className="hud-panel"
      style={{
        width: 224,
        padding: '9px 10px',
        pointerEvents: 'auto',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span style={{ fontSize: 10, fontWeight: 800, color: '#fbbf24', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
          Battle Meter
        </span>
        <div style={{ display: 'flex', gap: 3 }}>
          {(['damage', 'healing', 'tanked'] as MeterTab[]).map((t) => (
            <button
              key={t}
              className="hud-btn"
              onClick={() => setTab(t)}
              style={{
                padding: '2px 5px',
                fontSize: 10,
                borderColor: tab === t ? '#fbbf24' : 'transparent',
                background: tab === t ? 'rgba(245, 158, 11, 0.25)' : 'rgba(15, 23, 42, 0.5)',
              }}
            >
              {t === 'damage' ? '⚔️' : t === 'healing' ? '💚' : '🛡️'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {sorted.slice(0, 6).map((u) => {
          const val = getVal(u);
          const pct = Math.round((val / maxVal) * 100);
          return (
            <div key={u.instanceId} style={{ fontSize: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                <span style={{ color: u.alive ? '#f8fafc' : '#64748b', fontWeight: 600 }}>
                  {u.name.split(',')[0]} {'★'.repeat(u.star)}
                </span>
                <span style={{ color: '#cbd5e1', fontWeight: 700 }}>{val}</span>
              </div>
              <div style={{ height: 4, background: '#1e293b', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: barColor, transition: 'width 0.15s ease' }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
