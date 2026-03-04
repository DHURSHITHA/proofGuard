import React, { useEffect, useState } from 'react';
import MainShell from '../components/layout/MainShell';
import api from '../utils/api';
import '../styles/riskAnalytics.css';

const RISK_BUCKETS = [
  { key: 'low', label: 'Low Risk', className: 'pg-risk-low' },
  { key: 'medium', label: 'Medium Risk', className: 'pg-risk-medium' },
  { key: 'high', label: 'High Risk', className: 'pg-risk-high' },
];

function RiskAnalyticsPage() {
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
        setError(err?.response?.data?.message || 'Failed to load risk analytics.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [search]);

  const distribution = summary?.riskDistribution || {};

  return (
    <MainShell onSearch={setSearch}>
      <div className="pg-risk-analytics-root">
        {error && <div className="pg-error-banner">{error}</div>}
        <section className="pg-panel">
          <div className="pg-panel-header">
            <h2>Risk Distribution Analytics</h2>
            <span className="pg-panel-subtitle">Low / Medium / High split (month to date)</span>
          </div>

          {loading ? (
            <div className="pg-panel-loading">
              <div className="pg-spinner" />
            </div>
          ) : (
            <div className="pg-risk-dist-layout">
              <div className="pg-risk-bars-large">
                {RISK_BUCKETS.map((bucket) => (
                  <div key={bucket.key} className="pg-risk-row">
                    <div className="pg-risk-row-label">{bucket.label}</div>
                    <div className="pg-risk-row-track">
                      <div
                        className={`pg-risk-row-fill ${bucket.className}`}
                        style={{ width: `${distribution[bucket.key] || 0}%` }}
                      />
                    </div>
                    <div className="pg-risk-row-value">{distribution[bucket.key] || 0}%</div>
                  </div>
                ))}
              </div>

              <div className="pg-risk-pie-card">
                <div
                  className="pg-risk-pie"
                  style={{
                    background: `conic-gradient(
                      #22c55e 0 ${(distribution.low || 0) * 3.6}deg,
                      #f59e0b ${(distribution.low || 0) * 3.6}deg ${
                      ((distribution.low || 0) + (distribution.medium || 0)) * 3.6
                    }deg,
                      #ef4444 ${
                        ((distribution.low || 0) + (distribution.medium || 0)) * 3.6
                      }deg 360deg
                    )`,
                  }}
                />
                <div className="pg-muted">Risk mix snapshot</div>
              </div>
            </div>
          )}
        </section>
      </div>
    </MainShell>
  );
}

export default RiskAnalyticsPage;
