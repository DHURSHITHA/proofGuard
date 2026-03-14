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

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function TransactionDetailPage() {
  const { id } = useParams();
  const [txn, setTxn] = useState(null);
  const [insightState, setInsightState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [error, setError] = useState('');
  const [feedbackError, setFeedbackError] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [pendingDecision, setPendingDecision] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadTransaction() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/api/transactions/${id}`);
        if (!mounted) return;
        setTxn(res.data.transaction);
        setInsightState(null);
        setUploadedFileName('');
        setOverrideReason('');
        setPendingDecision('');
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Failed to load transaction.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadTransaction();
    return () => {
      mounted = false;
    };
  }, [id]);

  const fetchInsights = async (transactionId) => {
    setLoadingInsights(true);
    try {
      const res = await api.get(`/api/transactions/${transactionId}/ai-insights`);
      setInsightState(res.data.insight || null);
      setUploadedFileName(res.data.insight?.uploadedFileName || '');
    } catch (err) {
      setInsightState(null);
      throw err;
    } finally {
      setLoadingInsights(false);
    }
  };

  const submitDecision = async (decision) => {
    if (!txn || !insightState?.aiPrediction) return;

    const isOverride = insightState.aiPrediction !== decision;
    if (isOverride && !overrideReason.trim()) {
      setPendingDecision(decision);
      setFeedbackError('');
      return;
    }

    setSavingFeedback(true);
    setFeedbackError('');
    try {
      await api.post('/api/feedback', {
        transactionId: txn._id,
        decision,
        aiPrediction: insightState.aiPrediction,
        overrideReason: isOverride ? overrideReason.trim() : '',
      });
      setOverrideReason('');
      setPendingDecision('');
    } catch (err) {
      setFeedbackError(
        err?.response?.data?.message || 'Failed to submit analyst feedback.'
      );
    } finally {
      setSavingFeedback(false);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !txn) return;

    setUploadingFile(true);
    setFeedbackError('');
    setOverrideReason('');
    setPendingDecision('');
    try {
      const contentBase64 = await readFileAsBase64(file);
      await api.post(`/api/transactions/${txn._id}/attachments`, {
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        contentBase64,
      });
      await fetchInsights(txn._id);
    } catch (err) {
      setFeedbackError(
        err?.response?.data?.message || 'Failed to upload supporting document.'
      );
    } finally {
      setUploadingFile(false);
      // eslint-disable-next-line no-param-reassign
      event.target.value = '';
    }
  };

  const aiPrediction = insightState?.aiPrediction || '';
  const showOverrideReason =
    Boolean(pendingDecision)
    && Boolean(aiPrediction)
    && pendingDecision !== aiPrediction;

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
                  {txn.customer?.name}
                  {' '}
                  •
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

              <div className="pg-analyst-grid">
                <div className="pg-panel">
                  <h2>AI Explainable Insights</h2>
                  {feedbackError && <div className="pg-error-banner">{feedbackError}</div>}
                  <div className="pg-insights-card">
                    {loadingInsights && <div className="pg-muted">Running AI document analysis...</div>}
                    {!loadingInsights && !insightState && (
                      <div className="pg-muted">
                        No document uploaded. Upload a transaction file to generate AI insights.
                      </div>
                    )}
                    {!loadingInsights && insightState && (
                      <>
                        <div className="pg-ai-prediction-row">
                          <span className="pg-ai-prediction-label">AI Prediction</span>
                          <span
                            className={`pg-ai-prediction-badge ${
                              aiPrediction === 'True Alarm' ? 'pg-risk-high' : 'pg-risk-low'
                            }`}
                          >
                            {aiPrediction}
                          </span>
                        </div>
                        <ul className="pg-insights-list">
                          {(insightState.riskReasons || []).map((item, index) => (
                            <li key={`${index}-${item}`} className="pg-insight-item">
                              {item}
                            </li>
                          ))}
                        </ul>
                        <div className="pg-action-row pg-action-row-left">
                          <button
                            type="button"
                            className="pg-primary-button"
                            disabled={savingFeedback}
                            onClick={() => submitDecision('True Alarm')}
                          >
                            Mark as True Alarm
                          </button>
                          <button
                            type="button"
                            className="pg-outline-button"
                            disabled={savingFeedback}
                            onClick={() => submitDecision('False Alarm')}
                          >
                            Mark as False Alarm
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                  {showOverrideReason && (
                    <div className="pg-override-host">
                      <div className="pg-muted">
                        Your decision differs from the AI prediction. Provide a reason to continue.
                      </div>
                      <label className="pg-field">
                        <span className="pg-field-label">Override Reason</span>
                        <textarea
                          className="pg-input pg-textarea"
                          rows={4}
                          placeholder="Explain why your decision differs from the AI prediction."
                          value={overrideReason}
                          onChange={(event) => setOverrideReason(event.target.value)}
                        />
                      </label>
                    </div>
                  )}
                </div>

                <div className="pg-panel">
                  <h2>Analyst actions</h2>
                  <div className="pg-upload-block">
                    <label className="pg-primary-button pg-upload-button" htmlFor="supporting-doc-upload">
                      {uploadingFile ? 'Uploading...' : 'Upload Supporting Document'}
                    </label>
                    <input
                      id="supporting-doc-upload"
                      className="pg-upload-input"
                      type="file"
                      accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
                      disabled={uploadingFile}
                      onChange={handleFileUpload}
                    />
                    {uploadedFileName ? (
                      <div className="pg-uploaded-file">
                        Uploaded file:
                        {' '}
                        <strong>{uploadedFileName}</strong>
                      </div>
                    ) : (
                      <div className="pg-muted">
                        Upload a PDF, DOCX, or image document to run AI analysis for this transaction.
                      </div>
                    )}
                  </div>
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
