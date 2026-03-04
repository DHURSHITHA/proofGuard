import React, { useMemo } from 'react';
import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const COUNTRY_COORDS = {
  India: [20.5937, 78.9629],
  USA: [39.8283, -98.5795],
  China: [35.8617, 104.1954],
  Germany: [51.1657, 10.4515],
  Singapore: [1.3521, 103.8198],
  UK: [55.3781, -3.436],
  UAE: [23.4241, 53.8478],
  Japan: [36.2048, 138.2529],
};

const DEFAULT_HOTSPOTS = ['India', 'USA', 'China', 'Germany'];

function createCurvedPath(from, to, segments = 36) {
  const [fromLat, fromLng] = from;
  const [toLat, toLng] = to;
  const dx = toLng - fromLng;
  const dy = toLat - fromLat;
  const length = Math.max(Math.sqrt(dx * dx + dy * dy), 0.0001);
  const perpX = -dy / length;
  const perpY = dx / length;
  const bend = Math.min(12, Math.max(4, length * 0.15));

  return Array.from({ length: segments + 1 }, (_, index) => {
    const t = index / segments;
    const wave = Math.sin(Math.PI * t);
    const lat = fromLat + dy * t + perpX * bend * wave;
    const lng = fromLng + dx * t + perpY * bend * wave;
    return [lat, lng];
  });
}

function TradeFlowMap({ routes }) {
  const mappedRoutes = useMemo(
    () =>
      (routes || [])
        .map((txn) => {
          const origin = txn?.route?.origin;
          const destination = txn?.route?.destination;
          const originCoords = COUNTRY_COORDS[origin];
          const destinationCoords = COUNTRY_COORDS[destination];
          if (!originCoords || !destinationCoords) return null;
          return {
            id: txn._id,
            origin,
            destination,
            companyName: txn.customerName,
            riskScore: Math.round(txn.riskScore || 0),
            points: createCurvedPath(originCoords, destinationCoords),
          };
        })
        .filter(Boolean),
    [routes]
  );

  const hotspots = useMemo(() => {
    const scores = {};
    DEFAULT_HOTSPOTS.forEach((country) => {
      scores[country] = 0;
    });

    mappedRoutes.forEach((route) => {
      scores[route.origin] = (scores[route.origin] || 0) + 1;
      scores[route.destination] = (scores[route.destination] || 0) + 1;
    });

    return Object.entries(scores)
      .filter(([country]) => COUNTRY_COORDS[country])
      .map(([country, score]) => ({
        country,
        score,
        coords: COUNTRY_COORDS[country],
      }));
  }, [mappedRoutes]);

  return (
    <MapContainer
      className="pg-trade-map"
      center={[24, 8]}
      zoom={2}
      minZoom={2}
      maxZoom={8}
      worldCopyJump
      scrollWheelZoom
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {mappedRoutes.map((route) => (
        <Polyline
          key={route.id}
          positions={route.points}
          pathOptions={{
            className: 'pg-route-line',
            color: '#1d4ed8',
            weight: 3,
            opacity: 0.9,
          }}
        >
          <Tooltip sticky>
            {route.companyName}: {route.origin} to {route.destination} ({route.riskScore}/100)
          </Tooltip>
        </Polyline>
      ))}

      {hotspots.map((hotspot) => (
        <CircleMarker
          key={hotspot.country}
          center={hotspot.coords}
          radius={Math.max(6, 6 + hotspot.score)}
          pathOptions={{
            color: '#b45309',
            fillColor: '#ea580c',
            fillOpacity: 0.42,
            weight: 2,
            className: 'pg-hotspot-marker',
          }}
        >
          <Tooltip direction="top" offset={[0, -4]}>
            {hotspot.country}
          </Tooltip>
          <Popup>
            <strong>{hotspot.country}</strong>
            <br />
            Investigation activity score: {hotspot.score}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}

export default TradeFlowMap;
