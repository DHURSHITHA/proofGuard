import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../state/AuthContext';
import ProofGuardLogo from '../components/branding/ProofGuardLogo';
import LoginSecurityIllustration from '../components/illustrations/LoginSecurityIllustration';
import '../styles/login.css';

function LoginPage() {
  const { login, isAuthenticated, loading } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('Username and password are required.');
      return;
    }

    try {
      await login(username, password, rememberMe);
    } catch (err) {
      setError(
        err?.response?.data?.message || 'Unable to sign in. Please check your credentials.'
      );
    }
  };

  return (
    <div className="pg-login-root">
      <div className="pg-login-grid">
        <div className="pg-login-brand">
          <LoginSecurityIllustration />
          <ProofGuardLogo className="pg-logo-large" />
          <p className="pg-login-tagline">
            Trade fraud intelligence for banking, customs and corporate teams.
          </p>
          <ul className="pg-login-bullets">
            <li>End-to-end trade anomaly visibility</li>
            <li>Explainable AI risk scoring</li>
            <li>Feedback-driven model learning</li>
          </ul>
        </div>

        <div className="pg-login-card">
          <div className="pg-login-card-inner">
            <h1 className="pg-login-title">Secure Sign-In</h1>
            <p className="pg-login-subtitle">
              Access your trade risk cockpit. Multi-factor and device checks are enforced
              by your institution.
            </p>

            <form onSubmit={handleSubmit} className="pg-login-form" noValidate>
              <label className="pg-field">
                <span className="pg-field-label">Username</span>
                <input
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pg-input"
                  placeholder="e.g. bank_analyst"
                />
              </label>

              <label className="pg-field">
                <span className="pg-field-label">Password</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pg-input"
                  placeholder="Enter your password"
                />
              </label>

              <div className="pg-login-row">
                <label className="pg-checkbox">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Remember this device</span>
                </label>
                <button
                  type="button"
                  className="pg-link-button"
                  onClick={() => {
                    // Placeholder for future forgot-password flow
                    // Intentionally left as no-op for now.
                  }}
                >
                  Forgot password?
                </button>
              </div>

              {error && <div className="pg-error-banner">{error}</div>}

              <button
                type="submit"
                className="pg-primary-button pg-login-submit"
                disabled={loading}
              >
                {loading ? 'Signing in…' : 'Sign in'}
              </button>

              <p className="pg-login-disclaimer">
                By signing in you confirm that you are an authorised user and agree to
                institution security policies. All activity is monitored.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;

