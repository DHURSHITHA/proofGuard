import React, { useEffect, useState } from 'react';
import { Chip } from '@mui/material';
import { Link } from 'react-router-dom';
import MainShell from '../components/layout/MainShell';
import api from '../utils/api';
import '../styles/highRiskTransactions.css';

function riskClass(score) {
  if (score >= 70) return 'pg-risk-high';
  if (score >= 40) return 'pg-risk-medium';
  return 'pg-risk-low';
}

function getFraudReason(tags) {
  if (!Array.isArray(tags)) return 'Under investigation';
  const reason = tags.find((tag) => String(tag).toLowerCase() !== 'normal');
  return reason || 'Under investigation';
}

function HighRiskTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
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
        setTransactions(res.data.topHighRisk || []);
      } catch (err) {
        if (!mounted) return;
        setError(
          err?.response?.data?.message || 'Failed to load high-risk transactions.'
        );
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
      <div className="pg-high-risk-root">
        {error && <div className="pg-error-banner">{error}</div>}
        <section className="pg-panel">
          <div className="pg-panel-header">
            <h2>High Risk Transactions</h2>
            <span className="pg-panel-subtitle">Model-ranked suspicious trades</span>
          </div>

          {loading ? (
            <div className="pg-panel-loading">
              <div className="pg-spinner" />
            </div>
          ) : (
            <div className="pg-risk-card-grid">
              {transactions.map((txn) => (
                <article key={txn._id} className="pg-risk-card">
                  <Chip
                    label={txn.category || 'Uncategorized'}
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: 12,
                      right: 12,
                      borderRadius: '20px',
                      px: 0.8,
                      py: 0.2,
                      height: 'auto',
                      fontSize: '12px',
                      fontWeight: 500,
                      color: '#ffffff',
                      backgroundColor: '#16a34a',
                    }}
                  />
                  <div className="pg-risk-card-row">
                    <span className={`pg-risk-pill ${riskClass(txn.riskScore)}`}>
                      {Math.round(txn.riskScore)}/100
                    </span>
                    <span className="pg-risk-card-title">{txn.customerName}</span>
                  </div>
                  <div className="pg-risk-card-meta">
                    <strong>Product:</strong> {txn.productCategory}
                  </div>
                  <div className="pg-risk-card-meta">
                    <strong>Trade route:</strong> {txn.route?.origin} to {txn.route?.destination}
                  </div>
                  <div className="pg-risk-card-meta">
                    <strong>Date:</strong> {new Date(txn.date).toLocaleDateString()}
                  </div>
                  <div className="pg-risk-card-meta">
                    <strong>Fraud reason:</strong> {getFraudReason(txn.tags)}
                  </div>
                  <div className="pg-risk-card-actions">
                    <Link to={`/transactions/${txn._id}`} className="pg-outline-button">
                      Investigate
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {!loading && transactions.length === 0 && (
            <div className="pg-empty-state">
              No high-risk transactions for the active filters.
            </div>
          )}
        </section>
      </div>
    </MainShell>
  );
}

export default HighRiskTransactionsPage;
