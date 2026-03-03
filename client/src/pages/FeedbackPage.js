import React, { useEffect, useState } from 'react';
import MainShell from '../components/layout/MainShell';
import api from '../utils/api';
import '../styles/feedback.css';

function FeedbackPage() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/api/feedback');
        if (!mounted) return;
        setItems(res.data.items || []);
        setSummary(res.data.summary || null);
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Failed to load feedback view.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <MainShell>
      <div className="pg-feedback-root">
        {error && <div className="pg-error-banner">{error}</div>}
        <section className="pg-feedback-header">
          <div>
            <h1>Feedback &amp; learning</h1>
            <p className="pg-muted">
              Track analyst decisions and how the detection model is improving.
            </p>
          </div>
        </section>

        <section className="pg-feedback-grid">
          <div className="pg-panel">
            <h2>Model learning progress</h2>
            {summary ? (
              <ul className="pg-metrics-list">
                <li>
                  <span>True frauds confirmed</span>
                  <strong>{summary.trueFraudCount}</strong>
                </li>
                <li>
                  <span>False alarms</span>
                  <strong>{summary.falseAlarmCount}</strong>
                </li>
                <li>
                  <span>Estimated precision</span>
                  <strong>{summary.estimatedPrecision}%</strong>
                </li>
              </ul>
            ) : (
              <div className="pg-empty-state">
                No feedback recorded yet. Start marking transactions as True Fraud
                or False Alarm.
              </div>
            )}
          </div>

          <div className="pg-panel">
            <h2>Analyst feedback</h2>
            {loading ? (
              <div className="pg-panel-loading">
                <div className="pg-spinner" />
              </div>
            ) : (
              <table className="pg-table">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Decision</th>
                    <th>Notes</th>
                    <th>Analyst</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item._id}>
                      <td>#{item.transactionShortId}</td>
                      <td>{item.decision}</td>
                      <td>{item.analystNotes}</td>
                      <td>{item.analystName}</td>
                      <td>{new Date(item.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={5} className="pg-empty-state">
                        No feedback captured yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </MainShell>
  );
}

export default FeedbackPage;

