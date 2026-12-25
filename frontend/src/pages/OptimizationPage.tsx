import React from 'react';
import { Decision } from '../types';
import { CheckCircle2, Cpu } from 'lucide-react';

interface OptimizationPageProps {
  decision: Decision;
}

export const OptimizationPage: React.FC<OptimizationPageProps> = ({ decision: d }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Rule-based signal optimiser</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Scores each side from its queue (35%), waiting time (30%), density (20%) and 5-minute forecast (15%). After 10 seconds of green, the light changes if nobody is left on this side, if the other side scores more than twice as high, or after 90 seconds.
            </p>
          </div>
          <div className="badge badge-green">
            <Cpu size={14} /> RULE-BASED
          </div>
        </div>

        <div className="grid-2" style={{ marginTop: '20px' }}>
          <div className="glass-card" style={{ borderLeft: d.recommended_phase === 'NS' ? '4px solid var(--accent-green)' : '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600 }}>North-South (NS) Phase Priority</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-blue)' }}>{(d.ns_priority_score * 100).toFixed(1)} pts</span>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '6px', height: '10px' }}>
              <div style={{ width: `${Math.min(100, d.ns_priority_score * 100)}%`, height: '100%', background: 'var(--accent-blue)', borderRadius: '6px' }} />
            </div>
          </div>

          <div className="glass-card" style={{ borderLeft: d.recommended_phase === 'EW' ? '4px solid var(--accent-green)' : '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600 }}>East-West (EW) Phase Priority</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-amber)' }}>{(d.ew_priority_score * 100).toFixed(1)} pts</span>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '6px', height: '10px' }}>
              <div style={{ width: `${Math.min(100, d.ew_priority_score * 100)}%`, height: '100%', background: 'var(--accent-amber)', borderRadius: '6px' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Decision Rationale Audit */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 color="var(--accent-green)" size={20} /> Latest decision
        </h3>

        <div className="glass-card" style={{ background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '20px' }}>
          <div style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '8px', color: '#fff' }}>
            Recommendation: Set {d.recommended_phase} Green for {Math.round(d.recommended_green_sec)} seconds
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5', fontFamily: 'var(--font-mono)' }}>
            {d.reason}
          </p>
          <div style={{ marginTop: '14px', fontSize: '0.85rem', color: 'var(--accent-green)' }}>
            Expected queue reduction: ~{Math.round(d.expected_queue_reduction)} vehicles cleared
          </div>
        </div>
      </div>
    </div>
  );
};
