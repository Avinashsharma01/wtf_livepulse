import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const CrossGymChart = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/analytics/cross-gym');
        if (res.ok) {
          const result = await res.json();
          setData(result.map(d => ({
            ...d,
            gym_name: d.gym_name.replace('WTF Gyms - ', ''),
            total_revenue: parseFloat(d.total_revenue)
          })));
        }
      } catch (err) {
        console.error('Error:', err);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const formatCurrency = (val) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(0)}K`;
    return `₹${val}`;
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-header"><span className="card-title">Cross-Gym Revenue (30 Days)</span></div>
        <div className="skeleton skeleton-chart" />
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Cross-Gym Revenue Comparison (30 Days)</span>
      </div>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} tickFormatter={formatCurrency} />
          <YAxis dataKey="gym_name" type="category" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} width={110} />
          <Tooltip
            contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 6 }}
            formatter={(val) => [formatCurrency(val), 'Revenue']}
          />
          <Bar dataKey="total_revenue" fill="var(--accent)" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default CrossGymChart;
