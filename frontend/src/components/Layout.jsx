import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Camera,
  Compass,
  Heart,
  Home,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Ticket,
  X,
} from 'lucide-react';
import { Avatar, Button, SPRING_SNAPPY } from './ui';

// Exact preserved 8-item navigation menu (no Adventures!)
export const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home, dot: 'var(--sky)' },
  { id: 'memories', label: 'Our Memories', icon: Camera, dot: 'var(--mango)' },
  { id: 'wishlist', label: 'Wishlist', icon: Heart, dot: 'var(--pink)' },
  { id: 'ai', label: 'Bestie AI Planner', icon: Compass, dot: 'var(--green)' },
  { id: 'letters', label: 'Open When Letters', icon: Mail, dot: 'var(--lemon)' },
  { id: 'coupons', label: 'Bestie Coupons', icon: Ticket, dot: 'var(--chartreuse)' },
  { id: 'calendar', label: 'Calendar & Countdown', icon: CalendarDays, dot: 'var(--sky)' },
  { id: 'settings', label: 'Settings', icon: Settings, dot: 'var(--pink)' },
];

const MOBILE_PRIMARY = ['home', 'memories', 'ai', 'calendar'];

export default function Layout({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  user,
  profile,
  onLogout,
  children,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (id) => {
    onNavigate(id);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayName = profile?.name || user?.name || 'You';
  const bestieName = profile?.bestieName || 'Bestie';

  return (
    <div className={`app-shell${collapsed ? ' sidebar-collapsed' : ''}`}>
      {/* Mobile Top Bar with scroll-reactive crisp pop shadow */}
      <div className={`mobile-header${scrolled ? ' scrolled' : ''}`}>
        <button type="button" className="brand" onClick={() => go('home')}>
          <span className="brand-mark" style={{ width: 36, height: 36 }}>
            <Sun size={20} strokeWidth={2.4} />
          </span>
          <span className="brand-title" style={{ fontSize: '1.12rem' }}>
            Bestie Forever
          </span>
        </button>
        <Button
          variant="lemon"
          icon
          aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setDrawerOpen((v) => !v)}
        >
          {drawerOpen ? <X size={20} /> : <Menu size={20} />}
        </Button>
      </div>

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            className="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Collapsible Desktop Sidebar + Mobile Slide-Out Drawer */}
      <aside className={`sidebar${drawerOpen ? ' open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-top">
          <button type="button" className="brand" onClick={() => go('home')} title="Bestie Forever">
            <span className="brand-mark" aria-hidden="true">
              <Sun size={22} strokeWidth={2.4} />
            </span>
            <span className="brand-copy">
              <span className="brand-title">Bestie Forever</span>
              <span className="brand-sub">our little universe</span>
            </span>
          </button>

          <button
            type="button"
            className="collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={18} strokeWidth={2.3} /> : <PanelLeftClose size={18} strokeWidth={2.3} />}
          </button>
        </div>

        <ul className="nav-list">
          {NAV_ITEMS.map(({ id, label, icon: Icon, dot }) => {
            const active = activePage === id;
            return (
              <li key={id}>
                <motion.button
                  type="button"
                  className={`nav-item${active ? ' active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  data-tooltip={label}
                  title={collapsed ? label : undefined}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => go(id)}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      className="nav-active-bg"
                      transition={SPRING_SNAPPY}
                    />
                  )}
                  <span className="nav-item-content">
                    <span className="nav-icon-dot" style={{ background: active ? 'var(--white)' : dot }}>
                      <Icon size={17} strokeWidth={2.3} />
                    </span>
                    <span className="nav-label">{label}</span>
                  </span>
                </motion.button>
              </li>
            );
          })}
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
          <Button variant="secondary" icon onClick={onLogout} aria-label="Log out" title="Log out">
            <LogOut size={18} strokeWidth={2.2} />
          </Button>
        </div>
      </aside>

      {/* Main Content Canvas with Smooth Page Transitions */}
      <main className="main-area">
        <div className="content-container">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Bottom Quick-Nav Bar */}
      <nav className="mobile-bottom-nav" aria-label="Quick navigation">
        {MOBILE_PRIMARY.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id);
          const Icon = item.icon;
          const shortLabel =
            id === 'memories' ? 'Memories' : id === 'ai' ? 'Planner' : id === 'calendar' ? 'Dates' : 'Home';
          return (
            <button
              key={id}
              type="button"
              className={`mobile-tab${activePage === id ? ' active' : ''}`}
              onClick={() => go(id)}
            >
              <Icon size={20} strokeWidth={2.3} />
              <span>{shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={`mobile-tab${!MOBILE_PRIMARY.includes(activePage) ? ' active' : ''}`}
          onClick={() => setDrawerOpen(true)}
        >
          <Menu size={20} strokeWidth={2.3} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
