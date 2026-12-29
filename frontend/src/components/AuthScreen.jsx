import { useState } from 'react';
import { Flower2 } from 'lucide-react';
import { api } from '../api';
import { Button, Field, Input } from './ui';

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
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark" aria-hidden="true">
            <Flower2 size={26} strokeWidth={2} />
          </div>
          <h1>Bestie Forever</h1>
          <p>
            {mode === 'login'
              ? 'Sign in to our little universe of photos, plans, letters, and coupons.'
              : 'Create your colorful shared space for two best friends.'}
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
            {busy ? 'Opening...' : mode === 'login' ? 'Enter our universe' : 'Create our space'}
          </Button>
        </form>

        <div className="auth-switch">
          {mode === 'login' ? (
            <>
              New here?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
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
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
