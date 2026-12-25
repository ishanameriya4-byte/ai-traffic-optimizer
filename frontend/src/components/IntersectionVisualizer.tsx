import React from 'react';
import { IntersectionState } from '../types';

interface VisualizerProps {
  state: IntersectionState;
}

export const IntersectionVisualizer: React.FC<VisualizerProps> = ({ state }) => {
  const isNSGreen = state.current_phase === 'NS' && !state.changing;
  const isEWGreen = state.current_phase === 'EW' && !state.changing;
  const { NORTH: north, SOUTH: south, EAST: east, WEST: west } = state.directions;

  return (
    <div className="glass-panel" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', alignItems: 'center' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Simulated junction (10x speed)</h3>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className={`badge ${isNSGreen ? 'badge-green' : 'badge-red'}`}>NS: {isNSGreen ? 'GREEN' : 'RED'}</div>
          <div className={`badge ${isEWGreen ? 'badge-green' : 'badge-red'}`}>EW: {isEWGreen ? 'GREEN' : 'RED'}</div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
          <svg width="340" height="340" viewBox="0 0 400 400" style={{ background: '#070a0f', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <rect x="150" y="0" width="100" height="400" fill="#1e293b" />
            <rect x="0" y="150" width="400" height="100" fill="#1e293b" />

            <line x1="200" y1="0" x2="200" y2="150" stroke="#f59e0b" strokeWidth="3" strokeDasharray="10 10" />
            <line x1="200" y1="250" x2="200" y2="400" stroke="#f59e0b" strokeWidth="3" strokeDasharray="10 10" />
            <line x1="0" y1="200" x2="150" y2="200" stroke="#f59e0b" strokeWidth="3" strokeDasharray="10 10" />
            <line x1="250" y1="200" x2="400" y2="200" stroke="#f59e0b" strokeWidth="3" strokeDasharray="10 10" />

            <rect x="150" y="150" width="100" height="100" fill="#0f172a" stroke="#334155" strokeWidth="2" />

            <circle cx="170" cy="130" r="10" fill={isNSGreen ? '#10b981' : '#ef4444'} />
            <circle cx="230" cy="270" r="10" fill={isNSGreen ? '#10b981' : '#ef4444'} />
            <circle cx="270" cy="170" r="10" fill={isEWGreen ? '#10b981' : '#ef4444'} />
            <circle cx="130" cy="230" r="10" fill={isEWGreen ? '#10b981' : '#ef4444'} />

            <text x="200" y="30" fill="#f3f4f6" textAnchor="middle" fontSize="12" fontWeight="bold">NORTH</text>
            <text x="200" y="48" fill="#f59e0b" textAnchor="middle" fontSize="14" fontWeight="bold">{north.queue_length} waiting</text>
            <text x="200" y="370" fill="#f3f4f6" textAnchor="middle" fontSize="12" fontWeight="bold">SOUTH</text>
            <text x="200" y="388" fill="#f59e0b" textAnchor="middle" fontSize="14" fontWeight="bold">{south.queue_length} waiting</text>
            <text x="340" y="195" fill="#f3f4f6" textAnchor="middle" fontSize="12" fontWeight="bold">EAST</text>
            <text x="340" y="213" fill="#f59e0b" textAnchor="middle" fontSize="14" fontWeight="bold">{east.queue_length} waiting</text>
            <text x="60" y="195" fill="#f3f4f6" textAnchor="middle" fontSize="12" fontWeight="bold">WEST</text>
            <text x="60" y="213" fill="#f59e0b" textAnchor="middle" fontSize="14" fontWeight="bold">{west.queue_length} waiting</text>
          </svg>
      </div>
      <p style={{ marginTop: '16px', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
        {state.changing ? 'The light is changing' : `Green for ${state.active_green_sec} s so far`}
      </p>
    </div>
  );
};
