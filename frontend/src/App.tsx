import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { ExperimentsPage } from './pages/ExperimentsPage';
import { OptimizationPage } from './pages/OptimizationPage';
import { OverviewPage } from './pages/OverviewPage';
import { PredictionPage } from './pages/PredictionPage';
import { SimulationPage } from './pages/SimulationPage';
import { fetchState, setLevel } from './services/api';
import { IntersectionState, Level } from './types';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [state, setState] = useState<IntersectionState | null>(null);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const load = () => fetchState()
      .then((s) => { setState(s); setOnline(true); })
      .catch(() => setOnline(false));
    load();
    const timer = setInterval(load, 2000);
    return () => clearInterval(timer);
  }, []);

  const changeLevel = (level: Level) => setLevel(level).then(setState).catch(() => setOnline(false));

  if (!state) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: '#9ca3af' }}>
        {online ? 'Loading…' : 'Cannot reach the backend. Start it and this page will connect by itself.'}
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '40px' }}>
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} online={online} />
      <main style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 24px' }}>
        {activeTab === 'overview' && <OverviewPage state={state} onLevel={changeLevel} />}
        {activeTab === 'prediction' && <PredictionPage directions={Object.values(state.directions)} />}
        {activeTab === 'optimization' && <OptimizationPage decision={state.decision} />}
        {activeTab === 'simulation' && <SimulationPage />}
        {activeTab === 'experiments' && <ExperimentsPage />}
      </main>
    </div>
  );
};

export default App;
