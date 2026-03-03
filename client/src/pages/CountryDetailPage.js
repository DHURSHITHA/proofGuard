import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import MainShell from '../components/layout/MainShell';
import api from '../utils/api';
import '../styles/countryDetail.css';

function CountryDetailPage() {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/api/countries/${code}`);
        if (!mounted) return;
        setData(res.data);
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Failed to load country details.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [code]);

  return (
    <MainShell>
      <div className="pg-country-root">
        {error && <div className="pg-error-banner">{error}</div>}
        {loading && (
          <div className="pg-panel-loading">
            <div className="pg-spinner" />
          </div>
        )}
        {data && (
          <>
            <section className="pg-country-header">
              <div>
                <h1>{data.country}</h1>
                <p className="pg-muted">Trade anomaly profile</p>
              </div>
            </section>

            <section className="pg-country-grid">
              <div className="pg-panel">
                <h2>Trade flows</h2>
                <p className="pg-panel-subtitle">
                  Imports, exports and major partners (dummy visualisation).
                </p>
                <div className="pg-flow-chart-placeholder">
                  <div className="pg-flow-bar">Imports</div>
                  <div className="pg-flow-bar">Exports</div>
                  <div className="pg-flow-bar">Key partners</div>
                </div>
              </div>

              <div className="pg-panel">
                <h2>Historical trends</h2>
                <p className="pg-panel-subtitle">
                  Volume and pricing over time (ready for ML overlay).
                </p>
                <div className="pg-trend-chart-placeholder">
                  <div className="pg-trend-line" />
                </div>
              </div>

              <div className="pg-panel">
                <h2>Anomaly highlights</h2>
                <ul className="pg-anomaly-list">
                  {(data.anomalyHighlights || []).map((item) => (
                    <li key={item.id}>
                      <div className="pg-anomaly-title">{item.title}</div>
                      <div className="pg-muted">{item.description}</div>
                    </li>
                  ))}
                  {(!data.anomalyHighlights ||
                    data.anomalyHighlights.length === 0) && (
                    <li className="pg-empty-state">
                      No anomalies recorded for this period.
                    </li>
                  )}
                </ul>
              </div>
            </section>
          </>
        )}
      </div>
    </MainShell>
  );
}

export default CountryDetailPage;

