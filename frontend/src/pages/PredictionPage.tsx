import React from 'react';
import { ForecastCheckChart } from '../components/ForecastCheckChart';
import { fetchImportance, fetchMetrics } from '../services/api';
import { useFetch } from '../services/useFetch';
import { Direction } from '../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

const LABELS: Record<string, string> = {
  vehicle_count: 'Vehicles on the road',
  queue_length: 'Queue length',
  average_speed_kmh: 'Average speed',
  occupancy: 'Road space in use',
  density_veh_km: 'Vehicles per km',
  waiting_time_sec: 'Waiting time',
  congestion_score_current: 'Congestion now',
  arrivals_last_5min: 'Arrivals, last 5 min',
  arrivals_previous_5min: 'Arrivals, 5 min before that',
  adaptive_lights: 'Kind of lights',
};

interface PredictionPageProps {
  directions: Direction[];
}

export const PredictionPage: React.FC<PredictionPageProps> = ({ directions }) => {
  const { data: metrics, error } = useFetch(fetchMetrics);
  const { data: importance } = useFetch(fetchImportance);
  const importanceRows = Object.entries(importance?.horizon_15min ?? {})
    .map(([name, value]) => ({ feature: LABELS[name] ?? name, importance: Math.round(value * 100) }))
    .sort((a, b) => b.importance - a.importance);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '6px' }}>Congestion now and in 5, 10 and 15 minutes</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
          Three XGBoost models, one for each forecast time, trained on simulated traffic. Scores run from 0 (clear) to 100 (jammed).
        </p>

        <div style={{ height: '320px', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={directions} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="direction" stroke="#9ca3af" />
              <YAxis domain={[0, 100]} stroke="#9ca3af" />
              <Tooltip contentStyle={{ background: '#121824', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
              <Legend />
              <Bar isAnimationActive={false} dataKey="congestion_score" name="Current Score" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar isAnimationActive={false} dataKey="forecast_5min" name="+5 Min Forecast" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              <Bar isAnimationActive={false} dataKey="forecast_10min" name="+10 Min Forecast" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              <Bar isAnimationActive={false} dataKey="forecast_15min" name="+15 Min Forecast" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <ForecastCheckChart />

      <div className="grid-2">
        <div className="glass-panel" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '16px' }}>What the 15-minute model looks at</h3>
          <div style={{ height: '260px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={importanceRows} layout="vertical" margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" stroke="#9ca3af" unit="%" />
                <YAxis type="category" dataKey="feature" stroke="#9ca3af" fontSize={12} width={190} interval={0} />
                <Tooltip contentStyle={{ background: '#121824', border: '1px solid rgba(255,255,255,0.1)' }} />
                <Bar isAnimationActive={false} dataKey="importance" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Highest risk in the next 15 minutes</h3>
          {directions.map((p) => (
            <div key={p.direction} className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600 }}>{p.direction} Approach</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{p.forecast_5min} → {p.forecast_10min} → {p.forecast_15min} out of 100</div>
              </div>
              <span className={`badge ${p.risk_level === 'SEVERE' ? 'badge-red' : p.risk_level === 'HIGH' ? 'badge-amber' : 'badge-green'}`}>
                {p.risk_level}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '6px' }}>Forecast error</h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
          Measured on simulated runs that were not used for training. The simple guess says congestion stays as it is now.
          Lower MAE and RMSE are better, higher R² is better.
        </p>
        {error && <p>{error}</p>}
        {metrics && (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr>{['Forecast', 'MAE', 'RMSE', 'R²', 'Simple guess MAE', 'Simple guess RMSE', 'Simple guess R²'].map((h) => <th key={h} style={{ padding: '10px' }}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {[5, 10, 15].map((h) => {
                const { model, no_change_guess: guess } = metrics[`horizon_${h}min`];
                return (
                  <tr key={h} style={{ borderTop: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '10px', fontWeight: 600 }}>{h} minutes</td>
                    {[model.mae, model.rmse, model.r2_score, guess.mae, guess.rmse, guess.r2_score].map((v, i) =>
                      <td key={i} style={{ padding: '10px', fontFamily: 'var(--font-mono)', color: i < 3 ? '#fff' : 'var(--text-secondary)' }}>{v}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
