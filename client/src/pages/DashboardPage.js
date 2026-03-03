import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import MainShell from '../components/layout/MainShell';
import api from '../utils/api';
import '../styles/dashboard.css';

function riskClass(score) {
  if (score >= 70) return 'pg-risk-high';
  if (score >= 40) return 'pg-risk-medium';
  return 'pg-risk-low';
}

function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [topHighRisk, setTopHighRisk] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/api/dashboard/overview', {
          params: { q: search || undefined },
        });
        if (!mounted) return;
        setSummary(res.data.summary);
        setTopHighRisk(res.data.topHighRisk || []);
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Failed to load dashboard.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [search]);

  return (
    <MainShell onSearch={setSearch}>
      <div className="pg-dashboard-root">
        {error && <div className="pg-error-banner">{error}</div>}

        <section className="pg-summary-section">
          <div className="pg-summary-card">
            <div className="pg-summary-label">Total trades today</div>
            <div className="pg-summary-value">{summary?.totalTradesToday ?? '—'}</div>
            <div className="pg-summary-sub">
              Month to date: {summary?.totalTradesMonth ?? '—'}
            </div>
          </div>

          <div className="pg-summary-card">
            <div className="pg-summary-label">Anomalies detected</div>
            <div className="pg-summary-value">
              {summary?.anomaliesToday ?? '—'}
            </div>
            <div className="pg-summary-sub">
              High risk today: {summary?.highRiskToday ?? '—'}
            </div>
          </div>

          <div className="pg-summary-card">
            <div className="pg-summary-label">Risk distribution</div>
            <div className="pg-risk-bars">
              <span className="pg-risk-bar pg-risk-low">
                Low {summary?.riskDistribution?.low ?? 0}%
              </span>
              <span className="pg-risk-bar pg-risk-medium">
                Medium {summary?.riskDistribution?.medium ?? 0}%
              </span>
              <span className="pg-risk-bar pg-risk-high">
                High {summary?.riskDistribution?.high ?? 0}%
              </span>
            </div>
          </div>
        </section>

        <section className="pg-main-grid">
          <div className="pg-panel">
            <div className="pg-panel-header">
              <h2>Global trade flows</h2>
              <span className="pg-panel-subtitle">
                Click a country hotspot to investigate.
              </span>
            </div>
            <div className="pg-map-placeholder">
              <div className="pg-map-overlay">
                <div className="pg-map-glow" />
                <p>
                  Interactive map placeholder.
                  <br />
                  Backend can later feed geoJSON data here.
                </p>
              </div>
            </div>
          </div>

          <div className="pg-panel">
            <div className="pg-panel-header">
              <h2>High-risk transactions</h2>
              <span className="pg-panel-subtitle">Model-ranked suspicious trades.</span>
            </div>
            {loading ? (
              <div className="pg-panel-loading">
                <div className="pg-spinner" />
              </div>
            ) : (
              <ul className="pg-transaction-list">
                {topHighRisk.map((txn) => (
                  <li key={txn._id} className="pg-transaction-row">
                    <div className="pg-transaction-main">
                      <div className="pg-transaction-title">
                        <span className={`pg-risk-pill ${riskClass(txn.riskScore)}`}>
                          {Math.round(txn.riskScore)}/100
                        </span>
                        <span>{txn.customerName}</span>
                        <span className="pg-muted">•</span>
                        <span>{txn.productCategory}</span>
                      </div>
                      <div className="pg-transaction-meta">
                        <span>
                          {txn.route?.origin} → {txn.route?.destination}
                        </span>
                        <span className="pg-muted">•</span>
                        <span>{new Date(txn.date).toLocaleDateString()}</span>
                      </div>
                      <div className="pg-tag-row">
                        {(txn.tags || []).map((tag) => (
                          <span key={tag} className="pg-tag">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="pg-transaction-actions">
                      <Link to={`/transactions/${txn._id}`} className="pg-outline-button">
                        View
                      </Link>
                    </div>
                  </li>
                ))}

                {topHighRisk.length === 0 && (
                  <li className="pg-empty-state">
                    No high-risk transactions for the current filters.
                  </li>
                )}
              </ul>
            )}
          </div>
        </section>
      </div>
    </MainShell>
  );
}

export default DashboardPage;

