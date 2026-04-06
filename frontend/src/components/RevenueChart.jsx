import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import useStore from '../store/useStore';

const RevenueChart = () => {
  const { analyticsData, loading } = useStore();

  if (loading.analytics || !analyticsData) {
    return (
      <div className="card">
        <div className="card-header"><span className="card-title">Revenue by Plan Type</span></div>
        <div className="skeleton skeleton-chart" />
      </div>
    );
  }

  const data = (analyticsData.revenue_by_plan || []).map(d => ({
    plan_type: d.plan_type.charAt(0).toUpperCase() + d.plan_type.slice(1),
    total: parseFloat(d.total),
    count: parseInt(d.count)
  }));

  const formatCurrency = (val) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(0)}K`;
    return `₹${val}`;
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ background: 'var(--bg-secondary)', padding: 12, borderRadius: 6, border: '1px solid var(--border)' }}>
          <p style={{ fontWeight: 600 }}>{payload[0].payload.plan_type}</p>
          <p style={{ color: 'var(--accent)' }}>Revenue: {formatCurrency(payload[0].value)}</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Payments: {payload[0].payload.count}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Revenue by Plan Type (30 Days)</span>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="plan_type" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
          <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} tickFormatter={formatCurrency} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="total" fill="var(--accent)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default RevenueChart;
