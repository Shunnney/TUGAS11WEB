import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import AuthScreen from './components/AuthScreen';
import Layout, { NAV_ITEMS } from './components/Layout';
import { ToastContainer } from './components/ui';
import BestieAiPage from './pages/BestieAiPage';
import CalendarCountdownPage from './pages/CalendarCountdownPage';
import CouponsPage from './pages/CouponsPage';
import HomePage from './pages/HomePage';
import LettersPage from './pages/LettersPage';
import MemoriesPage from './pages/MemoriesPage';
import SettingsPage from './pages/SettingsPage';
import WishlistPage from './pages/WishlistPage';

const VALID_PAGES = new Set(NAV_ITEMS.map((n) => n.id));

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem('session'));
  } catch {
    return null;
  }
}

function readHashRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (raw === 'countdown') return { page: 'calendar', calendarTab: 'countdown' };
  if (VALID_PAGES.has(raw)) return { page: raw, calendarTab: 'calendar' };
  return { page: 'home', calendarTab: 'calendar' };
}

export default function App() {
  const [session, setSession] = useState(loadSession);
  const [route, setRoute] = useState(readHashRoute);
  const [profile, setProfile] = useState(null);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, tone = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const saveSession = useCallback((next) => {
    if (next) localStorage.setItem('session', JSON.stringify(next));
    else {
      localStorage.removeItem('session');
      setProfile(null);
    }
    setSession(next);
  }, []);

  const navigate = useCallback((nextTarget) => {
    if (nextTarget === 'countdown') {
      setRoute({ page: 'calendar', calendarTab: 'countdown' });
      if (window.location.hash !== '#countdown') window.location.hash = '#countdown';
      return;
    }
    const target = VALID_PAGES.has(nextTarget) ? nextTarget : 'home';
    setRoute({ page: target, calendarTab: 'calendar' });
    if (window.location.hash !== `#${target}`) {
      window.location.hash = `#${target}`;
    }
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(readHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Authenticated API helper: clears session automatically on 401 token expiry
  const call = useCallback(
    async (path, opts) => {
      try {
        return await api(path, { ...opts, token: session?.accessToken });
      } catch (err) {
        if (err.status === 401) {
          saveSession(null);
          notify('Your session expired. Please sign in again.', 'error');
        } else {
          notify(err.message || 'Something went wrong', 'error');
        }
        throw err;
      }
    },
    [session?.accessToken, saveSession, notify],
  );

  useEffect(() => {
    if (!session?.accessToken) return;
    api('/profile', { token: session.accessToken })
      .then(setProfile)
      .catch((err) => {
        if (err.status === 401) saveSession(null);
      });
  }, [session?.accessToken, saveSession]);

  const handleProfileUpdate = useCallback(
    (updated) => {
      setProfile(updated);
      if (updated?.name && session?.user && updated.name !== session.user.name) {
        saveSession({ ...session, user: { ...session.user, name: updated.name } });
      }
    },
    [session, saveSession],
  );

  if (!session) {
    return (
      <>
        <AuthScreen
          onLogin={(data) => {
            saveSession(data);
            navigate('home');
          }}
        />
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  return (
    <>
      <Layout
        activePage={route.page}
        onNavigate={navigate}
        user={session.user}
        profile={profile}
        onLogout={() => saveSession(null)}
      >
        {route.page === 'home' && (
          <HomePage call={call} onNavigate={navigate} profile={profile} onProfileLoaded={setProfile} />
        )}
        {route.page === 'memories' && <MemoriesPage call={call} token={session.accessToken} notify={notify} />}
        {route.page === 'wishlist' && <WishlistPage call={call} token={session.accessToken} notify={notify} />}
        {route.page === 'ai' && <BestieAiPage call={call} notify={notify} />}
        {route.page === 'letters' && <LettersPage call={call} user={session.user} notify={notify} />}
        {route.page === 'coupons' && <CouponsPage call={call} notify={notify} />}
        {route.page === 'calendar' && (
          <CalendarCountdownPage
            call={call}
            token={session.accessToken}
            notify={notify}
            initialTab={route.calendarTab}
          />
        )}
        {route.page === 'settings' && (
          <SettingsPage
            call={call}
            token={session.accessToken}
            user={session.user}
            profile={profile}
            onProfileUpdated={handleProfileUpdate}
            onLogout={() => saveSession(null)}
            notify={notify}
          />
        )}
      </Layout>
      <ToastContainer toasts={toasts} />
    </>
  );
}
