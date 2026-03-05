import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../state/AuthContext';
import ProofGuardLogo from '../branding/ProofGuardLogo';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/trade-flow-map', label: 'Trade Flow Map' },
  { to: '/risk-analytics', label: 'Risk Analytics' },
  { to: '/high-risk-transactions', label: 'High Risk Transactions' },
];

function TopBar({ onSearch }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    setIsMenuOpen(false);
    logout();
  };

  return (
    <>
      <header className="pg-topbar">
        <div className="pg-topbar-left">
          <button
            type="button"
            className="pg-logo pg-logo-button"
            onClick={() => navigate('/dashboard')}
            aria-label="Go to dashboard"
          >
            <ProofGuardLogo />
          </button>
          <nav className="pg-nav-links" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `pg-nav-link ${isActive ? 'pg-nav-link-active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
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
          <button type="button" className="pg-outline-button" onClick={handleLogout}>
            Sign out
          </button>
          <button
            type="button"
            className="pg-mobile-menu-toggle"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-label="Toggle navigation menu"
            aria-expanded={isMenuOpen}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      {isMenuOpen && (
        <div className="pg-mobile-menu">
          <nav className="pg-mobile-nav-links" aria-label="Mobile primary">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) =>
                  `pg-mobile-nav-link ${isActive ? 'pg-mobile-nav-link-active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}

export default TopBar;

