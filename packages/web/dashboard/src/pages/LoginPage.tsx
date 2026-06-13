import { useState } from 'react';

export function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('admin@healthos.com');
  const [password, setPassword] = useState('password');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulate auth — in production this calls POST /api/v1/auth/login
    await new Promise(r => setTimeout(r, 800));
    setLoading(false);
    onLogin();
  };

  return (
    <div className="login-page">
      <div className="login-bg-orb login-bg-orb-1" />
      <div className="login-bg-orb login-bg-orb-2" />

      <div className="login-card animate-fade-in">
        <div className="login-logo">
          <div className="login-logo-icon">🏥</div>
          <div className="login-logo-name">HealthOS</div>
        </div>

        <h1 className="login-title">Welcome back</h1>
        <p className="login-subtitle">Sign in to your healthcare platform</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              className="form-input"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@hospital.com"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="form-input"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button id="btn-login" className="login-btn" type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in to HealthOS'}
          </button>
        </form>

        <div className="login-hint">
          Demo: admin@healthos.com / password
        </div>
      </div>
    </div>
  );
}
