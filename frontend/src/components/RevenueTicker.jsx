import React from 'react';
import useStore from '../store/useStore';
import AnimatedNumber from './AnimatedNumber';

const RevenueTicker = () => {
  const { gymLiveData, loading } = useStore();

  if (loading.live || !gymLiveData) {
    return (
      <div className="card">
        <div className="card-header"><span className="card-title">Today's Revenue</span></div>
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-text" style={{ width: '50%' }} />
      </div>
    );
  }

  const revenue = gymLiveData.today_revenue || 0;

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Today's Revenue</span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {gymLiveData.name?.replace('WTF Gyms - ', '')}
        </span>
      </div>
      <AnimatedNumber
        value={revenue}
        prefix="₹"
        format={true}
        className="kpi-value"
        duration={400}
      />
      <div className="kpi-label">Collected today at this location</div>
    </div>
  );
};

export default RevenueTicker;
