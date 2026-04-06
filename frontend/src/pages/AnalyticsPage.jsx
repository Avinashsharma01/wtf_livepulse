import React from 'react';
import PeakHeatmap from '../components/PeakHeatmap';
import RevenueChart from '../components/RevenueChart';
import ChurnPanel from '../components/ChurnPanel';
import NewRenewalDonut from '../components/NewRenewalDonut';
import CrossGymChart from '../components/CrossGymChart';

const AnalyticsPage = () => {
  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Analytics</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          Performance insights and trends for the selected gym
        </p>
      </div>

      <PeakHeatmap />

      <div className="grid-analytics" style={{ marginTop: 16 }}>
        <RevenueChart />
        <NewRenewalDonut />
      </div>

      <div style={{ marginTop: 16 }}>
        <CrossGymChart />
      </div>

      <div style={{ marginTop: 16 }}>
        <ChurnPanel />
      </div>
    </div>
  );
};

export default AnalyticsPage;
