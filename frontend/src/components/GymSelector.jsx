import React from 'react';
import useStore from '../store/useStore';

const GymSelector = () => {
  const { gyms, selectedGymId, setSelectedGymId } = useStore();

  return (
    <select
      className="select"
      value={selectedGymId || ''}
      onChange={(e) => setSelectedGymId(e.target.value)}
      data-testid="gym-selector"
    >
      {gyms.map((gym) => (
        <option key={gym.id} value={gym.id} data-testid="gym-option">
          {gym.name} — {gym.city}
        </option>
      ))}
    </select>
  );
};

export default GymSelector;
