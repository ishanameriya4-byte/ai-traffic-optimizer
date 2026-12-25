import React from 'react';
import { IntersectionState, Level } from '../types';
import { IntersectionVisualizer } from '../components/IntersectionVisualizer';
import { Car, Clock, Zap, TrendingUp } from 'lucide-react';

interface OverviewPageProps {
  state: IntersectionState;
  onLevel: (level: Level) => void;
}

const LEVELS: [Level, string][] = [['quiet', 'Quiet'], ['normal', 'Normal'], ['rush', 'Rush hour']];

export const OverviewPage: React.FC<OverviewPageProps> = ({ state, onLevel }) => {
  const { NORTH: north, SOUTH: south, EAST: east, WEST: west } = state.directions;

  const totalVehicles = north.vehicle_count + south.vehicle_count + east.vehicle_count + west.vehicle_count;
  const totalQueue = north.queue_length + south.queue_length + east.queue_length + west.queue_length;
  const avgSpeed = ((north.average_speed_kmh + south.average_speed_kmh + east.average_speed_kmh + west.average_speed_kmh) / 4).toFixed(1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <span style={{ marginRight: '6px' }}>Traffic level</span>
        {LEVELS.map(([level, label]) => (
          <button key={level} className="choice" aria-pressed={state.level === level} onClick={() => onLevel(level)}>{label}</button>
        ))}
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginLeft: '6px' }}>
          Changes show within about 30 seconds
        </span>
      </div>

      {/* Top Metric Cards */}
      <div className="grid-4">
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ background: 'rgba(59, 130, 246, 0.15)', padding: '14px', borderRadius: '12px', color: 'var(--accent-blue)' }}>
            <Car size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Vehicles on the road</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{totalVehicles}</div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ background: 'rgba(245, 158, 11, 0.15)', padding: '14px', borderRadius: '12px', color: 'var(--accent-amber)' }}>
            <Clock size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Vehicles in the queues</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{totalQueue}</div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '14px', borderRadius: '12px', color: 'var(--accent-green)' }}>
            <Zap size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Average Speed</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{avgSpeed} <span style={{ fontSize: '0.9rem' }}>km/h</span></div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ background: 'rgba(139, 92, 246, 0.15)', padding: '14px', borderRadius: '12px', color: 'var(--accent-purple)' }}>
            <TrendingUp size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Active Signal Phase</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {state.changing ? 'Changing' : `${state.current_phase} Green`}
            </div>
          </div>
        </div>
      </div>

      {/* Topology Visualizer + Direction Breakdown */}
      <div className="grid-2">
        <IntersectionVisualizer state={state} />

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Congestion on each approach</h3>

          {[
            { ...north, direction: 'North' },
            { ...south, direction: 'South' },
            { ...east, direction: 'East' },
            { ...west, direction: 'West' },
          ].map((d) => (
            <div key={d.direction} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600 }}>{d.direction} Approach</span>
                <span className={`badge ${d.congestion_score > 60 ? 'badge-red' : d.congestion_score > 30 ? 'badge-amber' : 'badge-green'}`}>
                  Score {d.congestion_score}/100
                </span>
              </div>
              
              <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '6px', height: '8px', overflow: 'hidden' }}>
                <div style={{
                  width: `${d.congestion_score}%`,
                  height: '100%',
                  background: d.congestion_score > 60 ? 'var(--accent-red)' : d.congestion_score > 30 ? 'var(--accent-amber)' : 'var(--accent-green)',
                  transition: 'width 0.4s ease'
                }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                <span>Count: {d.vehicle_count}</span>
                <span>Queue: {d.queue_length}</span>
                <span>Speed: {d.average_speed_kmh} km/h</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
