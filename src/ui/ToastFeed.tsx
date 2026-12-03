import React from 'react';
import { ToastMessage } from '../data/types';

interface ToastFeedProps {
  toasts: ToastMessage[];
}

export const ToastFeed: React.FC<ToastFeedProps> = ({ toasts }) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: 70,
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        pointerEvents: 'none',
        zIndex: 30,
      }}
    >
      {toasts.slice(-3).map((t) => {
        const borderColor =
          t.kind === 'upgrade'
            ? '#fde047'
            : t.kind === 'warning'
            ? '#f87171'
            : t.kind === 'success'
            ? '#4ade80'
            : 'rgba(148, 163, 184, 0.45)';
        return (
          <div
            key={t.id}
            className="hud-panel"
            style={{
              padding: '5px 14px',
              fontSize: 12,
              fontWeight: 600,
              borderColor,
              color: t.kind === 'upgrade' ? '#fde047' : '#f8fafc',
            }}
          >
            {t.text}
          </div>
        );
      })}
    </div>
  );
};
