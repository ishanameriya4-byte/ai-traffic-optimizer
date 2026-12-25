import React from 'react';
import { Activity, Cpu, Layers, Play, BarChart3, Radio } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  online: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, online }) => {
  const navItems = [
    { id: 'overview', label: 'Live Overview', icon: Activity },
    { id: 'prediction', label: 'Forecasts', icon: Cpu },
    { id: 'optimization', label: 'Signal Optimizer', icon: Layers },
    { id: 'simulation', label: 'Run a Simulation', icon: Play },
    { id: 'experiments', label: 'Benchmarks', icon: BarChart3 },
  ];

  return (
    <header className="glass-panel" style={{ margin: '16px 24px', padding: '12px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ background: 'linear-gradient(135deg, #3b82f6, #10b981)', padding: '10px', borderRadius: '12px', display: 'flex', color: 'white' }}>
          <Radio size={24} />
        </div>
        <div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, background: 'linear-gradient(90deg, #fff, #9ca3af)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Traffic Signal Prototype
          </h1>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
            Simulated traffic, not a real junction
          </span>
        </div>
      </div>

      <nav style={{ display: 'flex', gap: '8px' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '10px',
                background: isActive ? 'rgba(59, 130, 246, 0.2)' : 'transparent',
                color: isActive ? '#fff' : 'var(--text-secondary)',
                fontWeight: isActive ? 600 : 400,
                fontSize: '0.875rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                outline: 'none',
                border: isActive ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid transparent',
              }}
            >
              <Icon size={16} color={isActive ? 'var(--accent-blue)' : 'currentColor'} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className={`badge ${online ? 'badge-green' : 'badge-red'}`}>
        <span className="dot-pulse" style={{ background: online ? 'var(--accent-green)' : 'var(--accent-red)' }}></span>
        {online ? 'Connected' : 'Backend offline'}
      </div>
    </header>
  );
};
