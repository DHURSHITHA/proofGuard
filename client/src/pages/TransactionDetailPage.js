import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import MainShell from '../components/layout/MainShell';
import api from '../utils/api';
import '../styles/transactionDetail.css';

function riskClass(score) {
  if (score >= 70) return 'pg-risk-high';
  if (score >= 40) return 'pg-risk-medium';
  return 'pg-risk-low';
}

function TransactionDetailPage() {
  const { id } = useParams();
  const [txn, setTxn] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedbackError, setFeedbackError] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [analystNotes, setAnalystNotes] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/api/transactions/${id}`);
        if (!mounted) return;
        setTxn(res.data.transaction);
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Failed to load transaction.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [id]);

  const submitFeedback = async (decision) => {
    if (!txn) return;
    setSavingFeedback(true);
    setFeedbackError('');
    try {
      await api.post('/api/feedback', {
        transactionId: txn._id,
        decision,
        analystNotes,
      });
    } catch (err) {
      setFeedbackError(
        err?.response?.data?.message || 'Failed to submit analyst feedback.'
      );
    } finally {
      setSavingFeedback(false);
    }
  };

  return (
    <MainShell>
      <div className="pg-txn-root">
        {loading && (
          <div className="pg-panel-loading">
            <div className="pg-spinner" />
          </div>
        )}
        {error && <div className="pg-error-banner">{error}</div>}
        {txn && (
          <>
            <section className="pg-txn-header">
              <div>
                <h1>
                  Transaction
                  {' '}
                  <span className="pg-muted">#{txn._id.slice(-6)}</span>
                </h1>
                <p className="pg-muted">
                  {txn.customer?.name} •
                  {' '}
                  {txn.product?.category}
                  {' '}
                  •
                  {' '}
                  {new Date(txn.date).toLocaleString()}
                </p>
              </div>
              <div className="pg-txn-score">
                <div className={`pg-risk-score-badge ${riskClass(txn.riskScore)}`}>
                  {Math.round(txn.riskScore)}
                  /100
                </div>
                <div className="pg-txn-tags">
                  {(txn.tags || []).map((tag) => (
                    <span key={tag} className="pg-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            <section className="pg-txn-grid">
              <div className="pg-panel">
                <h2>Transaction details</h2>
                <dl className="pg-detail-grid">
                  <div>
                    <dt>Customer</dt>
                    <dd>{txn.customer?.name}</dd>
                  </div>
                  <div>
                    <dt>Country</dt>
                    <dd>{txn.customer?.country}</dd>
                  </div>
                  <div>
                    <dt>Product</dt>
                    <dd>
                      {txn.product?.category}
                      {' '}
                      (
                      {txn.product?.HS_code}
                      )
                    </dd>
                  </div>
                  <div>
                    <dt>Amount</dt>
                    <dd>
                      $
                      {txn.amount?.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt>Route</dt>
                    <dd>
                      {txn.route?.origin}
                      {' '}
                      →
                      {' '}
                      {txn.route?.destination}
                      {txn.route?.transit?.length ? (
                        <span className="pg-muted">
                          {' '}
                          via
                          {' '}
                          {txn.route.transit.join(', ')}
                        </span>
                      ) : null}
                    </dd>
                  </div>
                </dl>

                <div className="pg-explanation">
                  <h3>Why the model flagged this</h3>
                  <p>{txn.explanation}</p>
                </div>
              </div>

              <div className="pg-panel">
                <h2>Route visualization</h2>
                <div className="pg-route-graph-placeholder">
                  <div className="pg-route-node pg-route-node-origin">
                    {txn.route?.origin}
                  </div>
                  {txn.route?.transit?.map((t) => (
                    <div key={t} className="pg-route-node pg-route-node-transit">
                      {t}
                    </div>
                  ))}
                  <div className="pg-route-node pg-route-node-destination">
                    {txn.route?.destination}
                  </div>
                </div>
              </div>

              <div className="pg-panel">
                <h2>Analyst actions</h2>
                {feedbackError && <div className="pg-error-banner">{feedbackError}</div>}
                <label className="pg-field">
                  <span className="pg-field-label">Analyst evidence / notes</span>
                  <textarea
                    className="pg-input pg-textarea"
                    rows={4}
                    placeholder="Capture context that will help train the model, e.g. 'This country rarely trades this HS code at this pricing.'"
                    value={analystNotes}
                    onChange={(e) => setAnalystNotes(e.target.value)}
                  />
                </label>
                <div className="pg-action-row">
                  <button
                    type="button"
                    className="pg-outline-button"
                    disabled={savingFeedback}
                    onClick={() => submitFeedback('False Alarm')}
                  >
                    Mark as False Alarm
                  </button>
                  <button
                    type="button"
                    className="pg-primary-button"
                    disabled={savingFeedback}
                    onClick={() => submitFeedback('True Fraud')}
                  >
                    Mark as True Fraud
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </MainShell>
  );
}

export default TransactionDetailPage;

