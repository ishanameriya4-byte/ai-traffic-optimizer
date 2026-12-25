import React from 'react';
import { fetchBenchmarks } from '../services/api';
import { useFetch } from '../services/useFetch';

const cell: React.CSSProperties = { padding: '12px 16px' };
const mono: React.CSSProperties = { ...cell, fontFamily: 'var(--font-mono)' };

export const ExperimentsPage: React.FC = () => {
  const { data, error } = useFetch(fetchBenchmarks);

  return (
    <div className="glass-panel" style={{ padding: '24px' }}>
      <h3 style={{ fontSize: '1.1rem', marginBottom: '8px' }}>Four ways to run the lights, compared</h3>
      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
        {data && `Averages of ${data.seeds} simulated runs of ${data.duration_sec / 60} minutes each. `}
        All get exactly the same cars. Numbers are the average wait per car. Well-timed lights use the best fixed times for the average traffic.
      </p>
      {error && <p>{error}</p>}
      {data && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                {['Scenario', 'Fixed, 45 s', 'Fixed, well timed', 'Adaptive, no forecast', 'Adaptive', 'Less waiting than well timed', 'Runs won']
                  .map((h) => <th key={h} style={cell}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.scenario} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ ...cell, fontWeight: 600 }}>{r.scenario.replace('_', ' ')}</td>
                  <td style={mono}>{r.fixed.avg_waiting_time_sec} s</td>
                  <td style={mono}>{r.tuned.avg_waiting_time_sec} s</td>
                  <td style={mono}>{r.adaptive_no_forecast.avg_waiting_time_sec} s</td>
                  <td style={{ ...mono, color: '#fff', fontWeight: 700 }}>{r.adaptive.avg_waiting_time_sec} s</td>
                  <td style={cell}><span className="badge badge-green">{r.less_waiting_than_tuned_pct}%</span></td>
                  <td style={mono}>{r.runs_better_than_tuned} of {data.seeds}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
