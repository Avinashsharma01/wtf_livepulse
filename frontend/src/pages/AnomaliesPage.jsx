import React from 'react';
import AnomalyTable from '../components/AnomalyTable';

const AnomaliesPage = () => {
  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Anomaly Detection</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          Real-time anomaly monitoring across all gym locations. Engine runs every 30 seconds.
        </p>
      </div>
      <AnomalyTable />
    </div>
  );
};

export default AnomaliesPage;
