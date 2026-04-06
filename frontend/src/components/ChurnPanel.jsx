import React from 'react';
import useStore from '../store/useStore';

const ChurnPanel = () => {
  const { analyticsData, loading } = useStore();

  if (loading.analytics || !analyticsData) {
    return (
      <div className="card">
        <div className="card-header"><span className="card-title">Churn Risk Members</span></div>
        <div className="skeleton skeleton-chart" />
      </div>
    );
  }

  const members = analyticsData.churn_risk || [];
  const criticalCount = members.filter(m => m.risk_level === 'CRITICAL').length;
  const highCount = members.filter(m => m.risk_level === 'HIGH').length;

  const formatDate = (ts) => {
    if (!ts) return 'Never';
    return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const getDaysAgo = (ts) => {
    if (!ts) return '—';
    const days = Math.floor((Date.now() - new Date(ts).getTime()) / (1000 * 60 * 60 * 24));
    return `${days}d ago`;
  };

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Churn Risk Members</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <span className="severity-badge critical">{criticalCount} Critical</span>
          <span className="severity-badge warning">{highCount} High</span>
        </div>
      </div>
      <div style={{ maxHeight: 300, overflowY: 'auto' }}>
        <table className="anomaly-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Last Check-in</th>
              <th>Risk</th>
            </tr>
          </thead>
          <tbody>
            {members.slice(0, 50).map((member) => (
              <tr key={member.id}>
                <td style={{ fontWeight: 500 }}>{member.name}</td>
                <td>
                  <span style={{ color: 'var(--text-secondary)' }}>{formatDate(member.last_checkin_at)}</span>
                  <br />
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{getDaysAgo(member.last_checkin_at)}</span>
                </td>
                <td>
                  <span className={`severity-badge ${member.risk_level === 'CRITICAL' ? 'critical' : 'warning'}`}>
                    {member.risk_level}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {members.length === 0 && (
          <div className="error-state">
            <div className="error-state-msg">No at-risk members found</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChurnPanel;
