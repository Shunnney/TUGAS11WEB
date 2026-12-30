import { useState } from 'react';
import { motion } from 'motion/react';
import { Sun } from 'lucide-react';
import { api } from '../api';
import { Button, Field, Input, SPRING_SNAPPY } from './ui';

export default function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'register') {
        await api('/auth/register', { method: 'POST', body: form });
      }
      const data = await api('/auth/login', {
        method: 'POST',
        body: { email: form.email, password: form.password },
      });
      onLogin(data);
    } catch (err) {
      setError(err.status === 429 ? 'Too many login attempts. Please wait a minute and try again.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={SPRING_SNAPPY}
      >
        {/* Color-block top banner strip */}
        <div className="auth-top-strip" aria-hidden="true">
          <span style={{ background: 'var(--sky)' }} />
          <span style={{ background: 'var(--green)' }} />
          <span style={{ background: 'var(--lemon)' }} />
          <span style={{ background: 'var(--mango)' }} />
          <span style={{ background: 'var(--pink)' }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: 24 }}>
          <div className="brand-mark" style={{ width: 56, height: 56, borderRadius: 16, marginBottom: 14 }} aria-hidden="true">
            <Sun size={28} strokeWidth={2.4} />
          </div>
          <h1 style={{ fontSize: '2.25rem' }}>Bestie Forever</h1>
          <p className="hand" style={{ margin: '4px 0 6px', fontSize: '1.45rem', color: 'var(--orange-red-deep)' }}>
            our little universe
          </p>
          <p style={{ margin: 0, color: 'var(--ink-secondary)', fontWeight: 500 }}>
            {mode === 'login'
              ? 'Open your colorful scrapbook, planner, letters, and coupon book.'
              : 'Create your shared pop scrapbook space for two best friends.'}
          </p>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <Field label="Your name" htmlFor="auth-name">
              <Input
                id="auth-name"
                placeholder="e.g. Putri"
                value={form.name}
                onChange={set('name')}
                minLength={2}
                maxLength={40}
                required
              />
            </Field>
          )}

          <Field label="Email address" htmlFor="auth-email">
            <Input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={set('email')}
              autoComplete="email"
              required
            />
          </Field>

          <Field label="Password" htmlFor="auth-password" hint={mode === 'register' ? 'At least 8 characters' : undefined}>
            <Input
              id="auth-password"
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={set('password')}
              minLength={mode === 'register' ? 8 : undefined}
              maxLength={72}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
          </Field>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <Button type="submit" disabled={busy} style={{ width: '100%', marginTop: 4 }}>
            {busy ? 'Opening...' : mode === 'login' ? 'Enter Our Universe' : 'Create Our Space'}
          </Button>
        </form>

        <div style={{ marginTop: 20, textAlign: 'center', fontSize: '0.96rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
          {mode === 'login' ? (
            <>
              New here?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                style={{ background: 'none', border: 0, color: 'var(--orange-red-deep)', fontWeight: 800, cursor: 'pointer', textDecoration: 'underline' }}
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have a space?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                style={{ background: 'none', border: 0, color: 'var(--orange-red-deep)', fontWeight: 800, cursor: 'pointer', textDecoration: 'underline' }}
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
