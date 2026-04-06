import React from 'react';
import useStore from '../store/useStore';

const AnomalyBadge = () => {
  const { anomalyCount } = useStore();

  if (anomalyCount === 0) return null;

  return (
    <span className="badge badge-red" style={{ position: 'relative', top: -2 }}>
      {anomalyCount}
    </span>
  );
};

export default AnomalyBadge;
