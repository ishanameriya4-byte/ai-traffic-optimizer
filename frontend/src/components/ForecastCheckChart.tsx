import React, { useEffect, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fetchCheck } from '../services/api';
import { ForecastCheck } from '../types';

const APPROACHES = ['NORTH', 'SOUTH', 'EAST', 'WEST'];

/** The 5-minute forecasts of the last hour, drawn over what really happened. */
export const ForecastCheckChart: React.FC = () => {
  const [approach, setApproach] = useState('NORTH');
  const [check, setCheck] = useState<ForecastCheck | null>(null);

  useEffect(() => {
    const load = () => fetchCheck().then(setCheck).catch(() => undefined);
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, []);

  const rows = check?.rows.map((r) => ({
    minute: r.minute, actual: r.actual[approach], forecast: r.forecast[approach],
  }));

  return (
    <div className="glass-panel" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '6px' }}>Were the forecasts right?</h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            The last hour of the live junction. The dashed line is what the model said 5 minutes earlier.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {APPROACHES.map((a) => (
            <button key={a} className="choice" aria-pressed={a === approach} onClick={() => setApproach(a)}>
              {a[0] + a.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>
      <div style={{ height: '280px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="minute" stroke="#9ca3af" minTickGap={30} />
            <YAxis stroke="#9ca3af" />
            <Tooltip contentStyle={{ background: '#121824', border: '1px solid rgba(255,255,255,0.1)' }} labelFormatter={(m) => `Minute ${m}`} />
            <Legend />
            <Line dataKey="actual" name="What happened" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line dataKey="forecast" name="Forecast made 5 minutes earlier" stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {check && (
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '10px' }}>
          Average error on all four approaches: <strong style={{ color: '#fff' }}>{check.model_mae} points</strong>.
          Guessing that nothing changes: {check.no_change_guess_mae} points.
        </p>
      )}
    </div>
  );
};
