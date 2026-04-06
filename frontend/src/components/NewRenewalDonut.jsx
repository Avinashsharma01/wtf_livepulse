import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import useStore from '../store/useStore';

const COLORS = ['#00D9FF', '#F59E0B'];

const NewRenewalDonut = () => {
  const { analyticsData, loading } = useStore();

  if (loading.analytics || !analyticsData) {
    return (
      <div className="card">
        <div className="card-header"><span className="card-title">New vs Renewal</span></div>
        <div className="skeleton skeleton-chart" style={{ height: 200 }} />
      </div>
    );
  }

  const data = (analyticsData.new_vs_renewal || []).map(d => ({
    name: d.payment_type === 'new' ? 'New Joiners' : 'Renewals',
    value: parseInt(d.count)
  }));

  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">New vs Renewal (30 Days)</span>
      </div>
      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              dataKey="value"
              label={({ name, value }) => `${name}: ${Math.round(value/total*100)}%`}
              labelLine={false}
            >
              {data.map((_, idx) => (
                <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 6 }}
              itemStyle={{ color: 'var(--text-primary)' }}
            />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <div className="error-state" style={{ height: 200 }}>
          <div className="error-state-msg">No payment data available</div>
        </div>
      )}
    </div>
  );
};

export default NewRenewalDonut;
