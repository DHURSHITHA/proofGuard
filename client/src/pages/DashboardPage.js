import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import MainShell from '../components/layout/MainShell';
import api from '../utils/api';
import '../styles/dashboard.css';

function DashboardPage() {
  const [summary, setSummary] = useState(null);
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

  const tradesToday = summary?.totalTradesToday || 0;
  const tradesMonth = summary?.totalTradesMonth || 1;
  const anomaliesToday = summary?.anomaliesToday || 0;
  const highRiskToday = summary?.highRiskToday || 0;

  return (
    <MainShell onSearch={setSearch}>
      <div className="pg-dashboard-root">
        {error && <div className="pg-error-banner">{error}</div>}

        <section className="pg-summary-section">
          <div className="pg-summary-card">
            <div className="pg-summary-label">Total trades today</div>
            <div className="pg-summary-value">{summary?.totalTradesToday ?? '--'}</div>
            <div className="pg-summary-sub">
              Month to date: {summary?.totalTradesMonth ?? '--'}
            </div>
          </div>

          <div className="pg-summary-card">
            <div className="pg-summary-label">Anomalies detected</div>
            <div className="pg-summary-value">{summary?.anomaliesToday ?? '--'}</div>
            <div className="pg-summary-sub">
              High risk today: {summary?.highRiskToday ?? '--'}
            </div>
          </div>
        </section>

        <section className="pg-panel pg-overview-panel">
          <div className="pg-panel-header">
            <h2>Global trade analytics</h2>
            <span className="pg-panel-subtitle">Live operational snapshot</span>
          </div>

          {loading ? (
            <div className="pg-panel-loading">
              <div className="pg-spinner" />
            </div>
          ) : (
            <div className="pg-overview-chart">
              <div className="pg-analytics-bars">
                <div className="pg-analytics-bar-wrap">
                  <span className="pg-analytics-label">Trades Today</span>
                  <div className="pg-analytics-track">
                    <div
                      className="pg-analytics-bar pg-analytics-bar-trades"
                      style={{
                        width: `${Math.min(100, (tradesToday / Math.max(1, tradesMonth)) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="pg-analytics-value">{tradesToday}</span>
                </div>

                <div className="pg-analytics-bar-wrap">
                  <span className="pg-analytics-label">Anomalies Today</span>
                  <div className="pg-analytics-track">
                    <div
                      className="pg-analytics-bar pg-analytics-bar-anomaly"
                      style={{
                        width: `${Math.min(100, (anomaliesToday / Math.max(1, tradesToday)) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="pg-analytics-value">{anomaliesToday}</span>
                </div>

                <div className="pg-analytics-bar-wrap">
                  <span className="pg-analytics-label">High Risk Today</span>
                  <div className="pg-analytics-track">
                    <div
                      className="pg-analytics-bar pg-analytics-bar-high"
                      style={{
                        width: `${Math.min(100, (highRiskToday / Math.max(1, tradesToday)) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="pg-analytics-value">{highRiskToday}</span>
                </div>
              </div>

              <div className="pg-dashboard-actions">
                <Link to="/high-risk-transactions" className="pg-outline-button">
                  View High Risk Transactions
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </MainShell>
  );
}

export default DashboardPage;
