import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { fetchComparison } from '../services/api';
import { Comparison } from '../types';

const change = (pct: number) => `${Math.abs(pct)}% ${pct >= 0 ? 'less' : 'more'} waiting`;

export const SimulationPage: React.FC = () => {
  const [scenario, setScenario] = useState('changing');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<Comparison | null>(null);
  const [error, setError] = useState('');

  const scenarios = [
    { id: 'low', name: 'Low traffic, 200 cars per hour' },
    { id: 'balanced', name: 'Balanced, 800 cars per hour' },
    { id: 'north_heavy', name: 'Busy north side, 1000 cars per hour' },
    { id: 'east_heavy', name: 'Busy east side, 1000 cars per hour' },
    { id: 'peak_hour', name: 'Peak hour, 1600 cars per hour' },
    { id: 'surge', name: 'Sudden surge after 5 minutes' },
    { id: 'uneven', name: 'Uneven, 900 cars per hour' },
    { id: 'changing', name: 'Changing, the rush moves from north/south to east/west' },
  ];

  const handleRun = async () => {
    setIsRunning(true);
    setError('');
    try {
      setResult(await fetchComparison(scenario, Math.floor(Math.random() * 100000)));
    } catch (e) {
      setError((e as Error).message);
    }
    setIsRunning(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '8px' }}>Run a simulation</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
          Simulates one hour of random traffic three times with the same cars: with 45-second lights, with well-timed fixed lights, and with adaptive lights.
        </p>

        <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>Traffic</label>
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--border-color)',
                color: '#fff',
                outline: 'none',
                fontFamily: 'var(--font-main)',
              }}
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id} style={{ background: '#121824' }}>{s.name}</option>
              ))}
            </select>

        <button
          onClick={handleRun}
          disabled={isRunning}
          style={{
            marginTop: '24px',
            width: '100%',
            padding: '14px',
            borderRadius: '12px',
            border: 'none',
            background: 'linear-gradient(135deg, #3b82f6, #10b981)',
            color: '#fff',
            fontWeight: 700,
            fontSize: '1rem',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 4px 20px rgba(59, 130, 246, 0.3)',
          }}
        >
          <Play size={20} /> {isRunning ? 'Simulating…' : 'Run simulation'}
        </button>
      </div>

      {error && <div className="glass-panel" style={{ padding: '24px' }}>{error}</div>}

      {result && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '16px' }}>Average wait per car</h3>
          <div className="grid-3">
            {([['Fixed, 45 seconds', result.fixed], ['Fixed, well timed', result.tuned], ['Adaptive', result.adaptive]] as const).map(([name, r]) => (
              <div key={name} className="glass-card">
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{name}</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 700, margin: '6px 0', fontFamily: 'var(--font-mono)' }}>{r.avg_waiting_time_sec} s</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {r.avg_queue_length} cars queued on average, {r.throughput} got through
                </div>
              </div>
            ))}
          </div>
          <p style={{ marginTop: '16px', color: 'var(--text-secondary)' }}>
            Adaptive lights: {change(result.less_waiting_than_tuned_pct)} than well-timed fixed lights,
            and {change(result.less_waiting_than_fixed_pct)} than 45-second lights.
          </p>
        </div>
      )}
    </div>
  );
};
