import React, { useRef, useEffect } from 'react';
import useStore from '../store/useStore';

const ActivityFeed = () => {
  const { events, gyms } = useStore();
  const feedRef = useRef(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
  }, [events]);

  const getGymName = (gymId) => {
    const gym = gyms.find(g => g.id === gymId);
    return gym ? gym.name.replace('WTF Gyms - ', '') : 'Unknown';
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const getEventIcon = (type) => {
    switch (type) {
      case 'checkin': return '→';
      case 'checkout': return '←';
      case 'payment': return '₹';
      default: return '•';
    }
  };

  const getEventLabel = (event) => {
    switch (event.event_type) {
      case 'checkin': return 'checked in';
      case 'checkout': return 'checked out';
      case 'payment': return `paid ₹${event.amount || ''}`;
      default: return event.event_type;
    }
  };

  return (
    <div className="card" style={{ height: '100%' }}>
      <div className="card-header">
        <span className="card-title">Activity Feed</span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          Last {events.length} events
        </span>
      </div>
      <div className="feed-container" ref={feedRef} data-testid="activity-feed">
        {events.length === 0 ? (
          <div className="error-state">
            <div className="error-state-msg">No events yet. Start the simulator to see live activity.</div>
          </div>
        ) : (
          events.map((event, idx) => (
            <div key={`${event.timestamp}-${idx}`} className="feed-item">
              <div className={`feed-type ${event.event_type}`}>
                {getEventIcon(event.event_type)}
              </div>
              <div className="feed-info">
                <div className="feed-name">{event.member_name || 'Member'}</div>
                <div className="feed-detail">
                  {getEventLabel(event)} at {getGymName(event.gym_id)}
                </div>
              </div>
              <div className="feed-time">{formatTime(event.timestamp)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ActivityFeed;
