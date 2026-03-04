import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MainShell from '../components/layout/MainShell';
import TradeFlowMap from '../components/map/TradeFlowMap';
import api from '../utils/api';
import '../styles/tradeFlowMap.css';

function TradeFlowMapPage() {
  const [routes, setRoutes] = useState([]);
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
        setRoutes(res.data.topHighRisk || []);
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Failed to load trade flow data.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [search]);

  const hotspots = useMemo(() => {
    const counts = {};
    routes.forEach((txn) => {
      const origin = txn.route?.origin;
      const destination = txn.route?.destination;
      if (origin) counts[origin] = (counts[origin] || 0) + 1;
      if (destination) counts[destination] = (counts[destination] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [routes]);

  return (
    <MainShell onSearch={setSearch}>
      <div className="pg-trade-flow-root">
        {error && <div className="pg-error-banner">{error}</div>}
        <section className="pg-panel">
          <div className="pg-panel-header">
            <h2>Global Trade Flow Map</h2>
            <span className="pg-panel-subtitle">
              Interactive world map, country routes, and investigation hotspots
            </span>
          </div>

          {loading ? (
            <div className="pg-panel-loading">
              <div className="pg-spinner" />
            </div>
          ) : (
            <div className="pg-trade-flow-grid">
              <div className="pg-world-map-surface" role="region" aria-label="Trade flow map">
                <TradeFlowMap routes={routes} />
              </div>

              <div className="pg-route-list-panel">
                <h3>Country Trade Routes</h3>
                <ul className="pg-route-list">
                  {routes.map((txn) => (
                    <li key={txn._id}>
                      <span className="pg-route-company">{txn.customerName}</span>
                      <span>
                        {txn.route?.origin} to {txn.route?.destination}
                      </span>
                    </li>
                  ))}
                  {routes.length === 0 && (
                    <li className="pg-empty-state">No routes available for current filters.</li>
                  )}
                </ul>
              </div>

              <div className="pg-hotspots-panel">
                <h3>Investigation Hotspots</h3>
                <div className="pg-hotspot-list">
                  {hotspots.map((item) => (
                    <Link
                      key={item.country}
                      to={`/countries/${item.country}`}
                      className="pg-hotspot-chip"
                    >
                      {item.country} ({item.count})
                    </Link>
                  ))}
                  {hotspots.length === 0 && (
                    <div className="pg-empty-state">No hotspot countries detected.</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </MainShell>
  );
}

export default TradeFlowMapPage;
