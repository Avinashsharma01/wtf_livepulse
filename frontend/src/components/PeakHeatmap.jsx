import React from 'react';
import useStore from '../store/useStore';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

const PeakHeatmap = () => {
  const { analyticsData, loading } = useStore();

  if (loading.analytics || !analyticsData) {
    return (
      <div className="card">
        <div className="card-header"><span className="card-title">Peak Hours Heatmap (7 Days)</span></div>
        <div className="skeleton skeleton-chart" />
      </div>
    );
  }

  const data = analyticsData.peak_hours || [];

  // Build lookup: { "day_hour": count }
  const lookup = {};
  let maxCount = 1;
  data.forEach(d => {
    const key = `${d.day_of_week}_${d.hour_of_day}`;
    const count = parseInt(d.checkin_count);
    lookup[key] = count;
    if (count > maxCount) maxCount = count;
  });

  const getColor = (count) => {
    if (count === 0) return 'var(--bg-card)';
    const intensity = count / maxCount;
    if (intensity > 0.8) return '#22C55E';
    if (intensity > 0.6) return '#4ADE80';
    if (intensity > 0.4) return '#86EFAC';
    if (intensity > 0.2) return '#16A34A44';
    return '#16A34A22';
  };

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Peak Hours Heatmap (7 Days)</span>
      </div>
      <div className="heatmap-grid">
        {/* Hour labels row */}
        <div className="heatmap-label" />
        {HOURS.map(h => (
          <div key={`h-${h}`} className="heatmap-hour-label">
            {h % 3 === 0 ? `${h}:00` : ''}
          </div>
        ))}

        {/* Data rows */}
        {DAYS.map((day, dayIdx) => (
          <React.Fragment key={day}>
            <div className="heatmap-label">{day}</div>
            {HOURS.map(hour => {
              const count = lookup[`${dayIdx}_${hour}`] || 0;
              return (
                <div
                  key={`${dayIdx}-${hour}`}
                  className="heatmap-cell"
                  style={{ background: getColor(count) }}
                  title={`${day} ${hour}:00 — ${count} check-ins`}
                >
                  {count > 0 ? count : ''}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default PeakHeatmap;
