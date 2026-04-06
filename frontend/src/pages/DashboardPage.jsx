import React from 'react';
import useStore from '../store/useStore';
import OccupancyWidget from '../components/OccupancyWidget';
import RevenueTicker from '../components/RevenueTicker';
import ActivityFeed from '../components/ActivityFeed';
import SimulatorPanel from '../components/SimulatorPanel';
import SummaryBar from '../components/SummaryBar';

const DashboardPage = () => {
  return (
    <div>
      <SummaryBar />
      <SimulatorPanel />
      <div className="grid-dashboard">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <OccupancyWidget />
          <RevenueTicker />
        </div>
        <div>
          <ActivityFeed />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <GymQuickList />
        </div>
      </div>
    </div>
  );
};

// Quick list of all gyms with occupancy
const GymQuickList = () => {
  const { gyms } = useStore();

  return (
    <div className="card" style={{ height: '100%' }}>
      <div className="card-header">
        <span className="card-title">All Gyms Status</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {gyms.map((gym) => {
          const pct = gym.capacity > 0 ? Math.round((gym.current_occupancy / gym.capacity) * 100) : 0;
          let color = 'var(--green)';
          if (pct > 85) color = 'var(--red)';
          else if (pct >= 60) color = 'var(--yellow)';

          return (
            <div key={gym.id} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '8px 12px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)'
            }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600 }}>{gym.name.replace('WTF Gyms - ', '')}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{gym.city}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color, fontSize: 14 }}>
                  {gym.current_occupancy ?? 0}/{gym.capacity}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{pct}%</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DashboardPage;
