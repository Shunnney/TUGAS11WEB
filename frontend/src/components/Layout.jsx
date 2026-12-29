import { useEffect, useState } from 'react';
import {
  CalendarDays,
  Camera,
  Flower2,
  Heart,
  Home,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { Avatar, Button } from './ui';

// 8 clean navigation items (Adventures removed; Calendar & Countdown merged)
export const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'memories', label: 'Our Memories', icon: Camera },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'ai', label: 'Bestie AI Planner', icon: Sparkles },
  { id: 'letters', label: 'Open When Letters', icon: Mail },
  { id: 'coupons', label: 'Bestie Coupons', icon: Ticket },
  { id: 'calendar', label: 'Calendar & Countdown', icon: CalendarDays },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY = ['home', 'memories', 'ai', 'calendar'];
const SIDEBAR_STORAGE_KEY = 'bestie_sidebar_collapsed';

function readInitialCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function Layout({ activePage, onNavigate, user, profile, onLogout, children }) {
  const [collapsed, setCollapsed] = useState(readInitialCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // ignore storage quota errors
    }
  }, [collapsed]);

  const go = (id) => {
    onNavigate(id);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayName = profile?.name || user?.name || 'You';
  const bestieName = profile?.bestieName || 'Bestie';

  return (
    <div className={`app-shell${collapsed ? ' sidebar-collapsed' : ''}`}>
      {/* Mobile top bar */}
      <div className="mobile-header">
        <button type="button" className="brand" onClick={() => go('home')}>
          <span className="brand-mark" style={{ width: 34, height: 34 }}>
            <Flower2 size={18} strokeWidth={2} />
          </span>
          <span className="brand-title" style={{ fontSize: '1.08rem' }}>
            our little universe
          </span>
        </button>
        <Button
          variant="soft"
          icon
          aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setDrawerOpen((v) => !v)}
        >
          {drawerOpen ? <X size={20} /> : <Menu size={20} />}
        </Button>
      </div>

      {drawerOpen && <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} aria-hidden="true" />}

      {/* Collapsible Desktop Sidebar + Mobile Slide-Out Drawer */}
      <aside className={`sidebar${drawerOpen ? ' open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-top">
          <button type="button" className="brand" onClick={() => go('home')} title="our little universe">
            <span className="brand-mark" aria-hidden="true">
              <Flower2 size={20} strokeWidth={2} />
            </span>
            <span className="brand-copy">
              <span className="brand-title">our little universe</span>
              <span className="brand-sub">bestie forever</span>
            </span>
          </button>

          <button
            type="button"
            className="collapse-btn"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <ul className="nav-list">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button
                type="button"
                className={`nav-item${activePage === id ? ' active' : ''}`}
                aria-current={activePage === id ? 'page' : undefined}
                data-tooltip={label}
                title={collapsed ? label : undefined}
                onClick={() => go(id)}
              >
                <Icon size={20} strokeWidth={2} />
                <span className="nav-label">{label}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-profile"
            onClick={() => go('settings')}
            title={`${displayName} & ${bestieName}`}
          >
            <div className="avatar-pair">
              <Avatar src={profile?.myAvatarUrl} name={displayName} size={34} />
              {!collapsed && <Avatar src={profile?.bestieAvatarUrl} name={bestieName} size={34} />}
            </div>
            <div className="sidebar-profile-meta">
              <div className="sidebar-profile-name">
                {displayName} &amp; {bestieName}
              </div>
              <div className="sidebar-profile-sub">{user?.email}</div>
            </div>
          </button>
          <Button variant="ghost" icon onClick={onLogout} aria-label="Log out" title="Log out">
            <LogOut size={18} />
          </Button>
        </div>
      </aside>

      {/* Full-Width Responsive Main Canvas */}
      <main className="main-area">
        <div className="content-container" key={activePage}>
          {children}
        </div>
      </main>

      {/* Mobile Bottom Quick-Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Quick navigation">
        {MOBILE_PRIMARY.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id);
          const Icon = item.icon;
          const shortLabel =
            id === 'memories' ? 'Memories' : id === 'ai' ? 'AI Plan' : id === 'calendar' ? 'Calendar' : 'Home';
          return (
            <button
              key={id}
              type="button"
              className={`mobile-tab${activePage === id ? ' active' : ''}`}
              onClick={() => go(id)}
            >
              <Icon size={20} strokeWidth={2} />
              <span>{shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={`mobile-tab${!MOBILE_PRIMARY.includes(activePage) ? ' active' : ''}`}
          onClick={() => setDrawerOpen(true)}
        >
          <Menu size={20} strokeWidth={2} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
