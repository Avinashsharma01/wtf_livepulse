import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import useWebSocket from './hooks/useWebSocket';
import useGymData from './hooks/useGymData';
import useStore from './store/useStore';
import GymSelector from './components/GymSelector';
import AnomalyBadge from './components/AnomalyBadge';
import ToastContainer from './components/ToastContainer';
import DashboardPage from './pages/DashboardPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AnomaliesPage from './pages/AnomaliesPage';

const App = () => {
  useWebSocket();
  useGymData();
  const { wsConnected } = useStore();

  return (
    <BrowserRouter>
      <div className="app-layout">
        {/* Navigation Bar */}
        <nav className="nav-bar">
          <div className="nav-brand">
            <span>⚡</span>
            <span>WTF <span className="nav-brand-accent">LIVEPULSE</span></span>
          </div>

          <div className="nav-links">
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Dashboard
            </NavLink>
            <NavLink to="/analytics" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Analytics
            </NavLink>
            <NavLink to="/anomalies" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Anomalies <AnomalyBadge />
            </NavLink>
          </div>

          <div className="nav-right">
            <GymSelector />
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className={`status-dot ${wsConnected ? 'connected' : 'disconnected'}`} />
              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                {wsConnected ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="main-content">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/anomalies" element={<AnomaliesPage />} />
          </Routes>
        </main>

        {/* Toast Notifications */}
        <ToastContainer />
      </div>
    </BrowserRouter>
  );
};

export default App;
