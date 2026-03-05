import React from 'react';

function LoginSecurityIllustration() {
  return (
    <div className="pg-security-illustration" aria-hidden="true">
      <svg viewBox="0 0 520 360">
        <defs>
          <linearGradient id="pgFlow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7dffca" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>

        <circle className="pg-security-orb pg-security-orb-one" cx="80" cy="65" r="44" />
        <circle className="pg-security-orb pg-security-orb-two" cx="445" cy="288" r="58" />

        <rect className="pg-security-doc" x="68" y="95" width="144" height="190" rx="16" />
        <rect className="pg-security-doc-line" x="93" y="134" width="92" height="10" rx="5" />
        <rect className="pg-security-doc-line" x="93" y="158" width="72" height="10" rx="5" />
        <rect className="pg-security-doc-line" x="93" y="182" width="84" height="10" rx="5" />

        <path
          className="pg-security-shield"
          d="M320 70 398 104v66c0 54-31 95-78 112-47-17-78-58-78-112v-66l78-34Z"
        />
        <path className="pg-security-check" d="m284 172 27 27 44-44" />

        <path className="pg-security-link" d="M210 188C242 188 248 152 278 151" />
        <path className="pg-security-link" d="M210 222c36-2 42 24 72 24" />

        <g className="pg-security-scan">
          <line x1="258" y1="122" x2="383" y2="122" />
          <line x1="252" y1="152" x2="389" y2="152" />
          <line x1="248" y1="182" x2="393" y2="182" />
          <line x1="252" y1="212" x2="389" y2="212" />
        </g>

        <path
          className="pg-security-data-flow"
          d="M45 308c86-52 191-34 252-68 52-30 67-79 158-83"
          stroke="url(#pgFlow)"
        />
      </svg>
    </div>
  );
}

export default LoginSecurityIllustration;
