import React from 'react';

function ProofGuardLogo({ className = '', compact = false }) {
  return (
    <div className={`pg-brand ${className}`.trim()}>
      <svg
        className="pg-brand-icon"
        viewBox="0 0 64 64"
        role="img"
        aria-label="ProofGuard logo"
      >
        <defs>
          <linearGradient id="pgShieldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7dffca" />
            <stop offset="100%" stopColor="#0eff9c" />
          </linearGradient>
        </defs>
        <path
          d="M32 6 53 14v17c0 13-8.2 22.6-21 27-12.8-4.4-21-14-21-27V14L32 6z"
          fill="rgba(2, 6, 23, 0.7)"
          stroke="url(#pgShieldGradient)"
          strokeWidth="3"
        />
        <path
          d="m23.5 32.5 5.8 5.8L41 25.8"
          fill="none"
          stroke="#7dffca"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 22.5h6.5M41 22.5h6.5M15.5 27.5h4.5M44 27.5h4.5"
          stroke="rgba(125, 255, 202, 0.75)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span className="pg-brand-wordmark">
          <span className="pg-logo-accent">Proof</span>
          <span className="pg-logo-guard">Guard</span>
        </span>
      )}
    </div>
  );
}

export default ProofGuardLogo;
