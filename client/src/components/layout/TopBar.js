import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../state/AuthContext';
import ProofGuardLogo from '../branding/ProofGuardLogo';
import api from '../../utils/api';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/trade-flow-map', label: 'Trade Flow Map' },
  { to: '/risk-analytics', label: 'Risk Analytics' },
  { to: '/high-risk-transactions', label: 'High Risk Transactions' },
];

function formatTimestamp(value) {
  if (!value) return 'Just now';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Just now';

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60 * 1000) return 'Just now';

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TopBar({ onSearch, onDashboardUpdate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notification, setNotification] = useState(null);
  const [loadingNotification, setLoadingNotification] = useState(false);

  const handleLogout = () => {
    setIsMenuOpen(false);
    setIsNotificationsOpen(false);
    setNotification(null);
    logout();
  };

  const handleNotificationClick = async () => {
    setIsNotificationsOpen((open) => !open);
    if (isNotificationsOpen || loadingNotification) return;

    setLoadingNotification(true);
    try {
      const res = await api.post('/api/dashboard/latest-alert');
      setNotification(res.data.latestAlert || null);
      onDashboardUpdate?.({
        summary: res.data.summary || null,
        topHighRisk: res.data.topHighRisk || [],
      });
    } finally {
      setLoadingNotification(false);
    }
  };

  const openNotificationTransaction = () => {
    if (!notification?.mongoId) return;
    setIsNotificationsOpen(false);
    navigate(`/transactions/${notification.mongoId}`);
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
          <div className="pg-notification-wrap">
            <button
              type="button"
              className="pg-notification-badge"
              title="New flagged anomalies"
              onClick={handleNotificationClick}
            >
              &#128276;
              <span className="pg-notification-dot" />
            </button>
            {isNotificationsOpen && (
              <div className="pg-notification-dropdown">
                {loadingNotification && (
                  <div className="pg-notification-loading">Loading latest transaction alert...</div>
                )}
                {!loadingNotification && notification && (
                  <button
                    type="button"
                    className="pg-notification-card"
                    onClick={openNotificationTransaction}
                  >
                    <div className="pg-notification-title-row">
                      <strong>{notification.title}</strong>
                      <span className="pg-risk-pill pg-risk-high">
                        Risk Score:
                        {' '}
                        {notification.riskScore}%
                      </span>
                    </div>
                    <div className="pg-notification-text">{notification.message}</div>
                    <div className="pg-notification-text">
                      Transaction ID:
                      {' '}
                      {notification.transactionId}
                    </div>
                    <div className="pg-notification-text">
                      Exporter:
                      {' '}
                      {notification.exporter}
                    </div>
                    <div className="pg-notification-text">
                      Importer:
                      {' '}
                      {notification.importer}
                    </div>
                    <div className="pg-notification-text">
                      Origin:
                      {' '}
                      {notification.origin}
                    </div>
                    <div className="pg-notification-text">
                      Destination:
                      {' '}
                      {notification.destination}
                    </div>
                    <div className="pg-notification-text">
                      Risk Level:
                      {' '}
                      {notification.riskLevel}
                    </div>
                    <div className="pg-notification-meta">
                      {notification.transactionId}
                      {' '}
                      |
                      {' '}
                      Risk Score:
                      {' '}
                      {notification.riskScore}%
                    </div>
                    <div className="pg-notification-time">
                      {formatTimestamp(notification.timestamp)}
                    </div>
                  </button>
                )}
              </div>
            )}
          </div>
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
