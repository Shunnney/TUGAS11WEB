import { useEffect, useMemo, useState } from 'react';
import { api } from './api';

const TONES = ['#ffd3e6', '#e3d6ff', '#c9f5e1', '#fff1b0', '#cfe8ff'];

function loadSession() {
  try { return JSON.parse(localStorage.getItem('session')); } catch { return null; }
}

export default function App() {
  const [session, setSession] = useState(loadSession);
  const saveSession = (s) => {
    s ? localStorage.setItem('session', JSON.stringify(s)) : localStorage.removeItem('session');
    setSession(s);
  };

  return (
    <main className="wrap">
      <header>
        <div className="envelope" aria-hidden="true">💌</div>
        <h1>Bestie Coupon Book</h1>
        <p className="hand">
          {session ? `Made with love for ${session.user.name}` : 'Redeemable anytime. No expiry date. No refunds on hugs.'}
        </p>
        {session && <button className="ghost" onClick={() => saveSession(null)}>Log out</button>}
      </header>

      {session ? <Book session={session} onExpired={() => saveSession(null)} /> : <AuthForm onLogin={saveSession} />}

      <footer className="hand">made with 💖 and a little bit of bcrypt</footer>
    </main>
  );
}

function AuthForm({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (mode === 'register') await api('/auth/register', { method: 'POST', body: f });
      onLogin(await api('/auth/login', { method: 'POST', body: { email: f.email, password: f.password } }));
    } catch (e) {
      setErr(e.status === 429 ? 'Too many attempts. Wait a minute, then try again 🧘' : e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel auth" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Open your coupon book' : 'Make a new coupon book'}</h2>
      {mode === 'register' && <input placeholder="Name (the lucky bestie)" value={f.name} onChange={set('name')} minLength={2} maxLength={40} required />}
      <input type="email" placeholder="Email" value={f.email} onChange={set('email')} required />
      <input type="password" placeholder="Password (8+ characters)" value={f.password} onChange={set('password')} minLength={mode === 'register' ? 8 : undefined} required />
      {err && <p className="error" role="alert">{err}</p>}
      <button disabled={busy}>{mode === 'login' ? 'Log in' : 'Create book'}</button>
      <button type="button" className="ghost" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
        {mode === 'login' ? 'No book yet? Create one' : 'Already have one? Log in'}
      </button>
    </form>
  );
}

function Book({ session, onExpired }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [party, setParty] = useState(false);

  // Calls the API with the JWT; an expired/invalid token (401) sends the user back to login
  async function call(path, opts) {
    try {
      return await api(path, { ...opts, token: session.accessToken });
    } catch (e) {
      if (e.status === 401) onExpired();
      else setToast(e.message);
      throw e;
    }
  }

  useEffect(() => {
    call('/coupons').then(setItems).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const replace = (c) => setItems((xs) => xs.map((x) => (x.id === c.id ? c : x)));

  const add = async (v) => {
    try { const c = await call('/coupons', { method: 'POST', body: v }); setItems((xs) => [c, ...xs]); return true; } catch { return false; }
  };
  const edit = async (id, v) => {
    try { replace(await call(`/coupons/${id}`, { method: 'PATCH', body: v })); return true; } catch { return false; }
  };
  const redeem = async (id) => {
    try { replace(await call(`/coupons/${id}/redeem`, { method: 'POST' })); setParty(true); setToast('Redeemed! Go collect your prize 🎁'); } catch {}
  };
  const remove = async (id) => {
    if (!confirm('Tear up this coupon? 😢')) return;
    try { await call(`/coupons/${id}`, { method: 'DELETE' }); setItems((xs) => xs.filter((x) => x.id !== id)); } catch {}
  };

  const left = items.filter((c) => !c.redeemed).length;

  return (
    <>
      <section className="panel">
        <h2>Add a coupon</h2>
        <CouponForm label="Add to book" onSubmit={add} />
      </section>

      <p className="count hand">{loading ? 'Opening the book…' : `${left} of ${items.length} coupons left`}</p>
      {!loading && items.length === 0 && <p className="empty">The book is empty. Add your first coupon above.</p>}

      <ul className="tickets">
        {items.map((c, i) => (
          <Ticket key={c.id} c={c} tone={TONES[i % TONES.length]} onRedeem={redeem} onEdit={edit} onDelete={remove} />
        ))}
      </ul>

      {toast && <div className="toast" role="status">{toast}</div>}
      {party && <Confetti onDone={() => setParty(false)} />}
    </>
  );
}

function CouponForm({ initial = { emoji: '🎁', title: '', description: '' }, label, onSubmit, onCancel }) {
  const [v, setV] = useState(initial);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  return (
    <form
      className="couponform"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await onSubmit(v)) setV(initial);
      }}
    >
      <input className="emoji" value={v.emoji} onChange={set('emoji')} maxLength={8} required aria-label="Emoji" />
      <input value={v.title} onChange={set('title')} placeholder="e.g. One free movie night" maxLength={80} required aria-label="Title" />
      <input value={v.description} onChange={set('description')} placeholder="The fine print (make it funny)" maxLength={300} aria-label="Fine print" />
      <button>{label}</button>
      {onCancel && <button type="button" className="ghost" onClick={onCancel}>Cancel</button>}
    </form>
  );
}

function Ticket({ c, tone, onRedeem, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="ticket editing" style={{ '--tone': tone }}>
        <CouponForm
          initial={{ emoji: c.emoji, title: c.title, description: c.description }}
          label="Save changes"
          onCancel={() => setEditing(false)}
          onSubmit={async (v) => { if (await onEdit(c.id, v)) setEditing(false); return false; }}
        />
      </li>
    );
  }

  return (
    <li className={`ticket${c.redeemed ? ' done' : ''}`} style={{ '--tone': tone }}>
      <div className="stub" aria-hidden="true">{c.emoji}</div>
      <div className="body">
        {/* React escapes these values, so a title like <script> is shown as text, never executed */}
        <h3>{c.title}</h3>
        {c.description && <p className="hand">{c.description}</p>}
        {c.redeemed && <small>Redeemed on {new Date(c.redeemedAt).toLocaleDateString()}</small>}
        <div className="actions">
          {!c.redeemed && <button onClick={() => onRedeem(c.id)}>Redeem</button>}
          <button className="ghost" onClick={() => setEditing(true)}>Edit</button>
          <button className="ghost" onClick={() => onDelete(c.id)}>Delete</button>
        </div>
      </div>
      {c.redeemed && <span className="stamp">REDEEMED</span>}
    </li>
  );
}

function Confetti({ onDone }) {
  const bits = useMemo(
    () => Array.from({ length: 28 }, (_, i) => ({
      e: ['🎉', '💖', '✨', '🧋', '🌸'][i % 5],
      x: Math.random() * 100,
      d: Math.random() * 0.5,
      r: Math.random() * 720 - 360,
    })),
    [],
  );
  useEffect(() => { const t = setTimeout(onDone, 1800); return () => clearTimeout(t); }, []);
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => <span key={i} style={{ '--x': `${b.x}vw`, '--d': `${b.d}s`, '--r': `${b.r}deg` }}>{b.e}</span>)}
    </div>
  );
}
