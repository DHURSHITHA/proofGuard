import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../state/AuthContext';

const MODES = [
  { id: 'Banking', label: 'Banking' },
  { id: 'Customs', label: 'Customs' },
  { id: 'Corporate', label: 'Corporate' },
];

function TopBar({ onSearch }) {
  const { user, logout, switchMode } = useAuth();
  const navigate = useNavigate();

  const handleModeChange = async (mode) => {
    await switchMode(mode);
  };

  return (
    <header className="pg-topbar">
      <div className="pg-topbar-left">
        <div className="pg-logo" onClick={() => navigate('/dashboard')} aria-hidden="true">
          <span className="pg-logo-accent">Proof</span>
          <span>Guard</span>
        </div>
        <div className="pg-mode-switch">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => handleModeChange(mode.id)}
              className={`pg-pill-button ${
                user?.mode === mode.id ? 'pg-pill-button-active' : ''
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>
      <div className="pg-topbar-center">
        <input
          className="pg-search-input"
          type="text"
          placeholder="Search by country, product, customer, route"
          onChange={(e) => onSearch?.(e.target.value)}
        />
      </div>
      <div className="pg-topbar-right">
        <button
          type="button"
          className="pg-notification-badge"
          title="New flagged anomalies"
        >
          &#128276;
          <span className="pg-notification-dot" />
        </button>
        <div className="pg-user-pill">
          <div className="pg-user-avatar">
            {user?.username?.slice(0, 2).toUpperCase()}
          </div>
          <div className="pg-user-meta">
            <span className="pg-user-name">{user?.username}</span>
            <span className="pg-user-role">{user?.role}</span>
          </div>
        </div>
        <button type="button" className="pg-outline-button" onClick={logout}>
          Sign out
        </button>
      </div>
    </header>
  );
}

export default TopBar;

