import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { LogOut, Save, Shield } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  ImageUpload,
  Input,
  PageHeader,
  Skeleton,
  SPRING_SNAPPY,
  Textarea,
} from '../components/ui';
import { formatLongDate } from '../utils/dates';

function SpringToggle({ checked, onToggle, label, description }) {
  return (
    <div className="toggle-row">
      <div>
        <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>{label}</div>
        <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`toggle-track${checked ? ' on' : ''}`}
        onClick={onToggle}
      >
        <motion.span layout className="toggle-thumb" transition={SPRING_SNAPPY} />
      </button>
    </div>
  );
}

export default function SettingsPage({
  call,
  token,
  user,
  profile,
  onProfileUpdated,
  sidebarCollapsed,
  onToggleSidebar,
  reducedMotion,
  onToggleReducedMotion,
  onLogout,
  notify,
  celebrate,
}) {
  const [loading, setLoading] = useState(!profile);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: profile?.name || user?.name || '',
    bestieName: profile?.bestieName || 'My Bestie',
    friendshipStartDate: profile?.friendshipStartDate || '',
    myCity: profile?.myCity || '',
    bestieCity: profile?.bestieCity || '',
    motto: profile?.motto || 'Making memories, planning trips, and finding cute new places together.',
    myAvatarUrl: profile?.myAvatarUrl || '',
    bestieAvatarUrl: profile?.bestieAvatarUrl || '',
  });

  useEffect(() => {
    call('/profile')
      .then((p) => {
        setForm({
          name: p.name || '',
          bestieName: p.bestieName || '',
          friendshipStartDate: p.friendshipStartDate || '',
          myCity: p.myCity || '',
          bestieCity: p.bestieCity || '',
          motto: p.motto || '',
          myAvatarUrl: p.myAvatarUrl || '',
          bestieAvatarUrl: p.bestieAvatarUrl || '',
        });
        onProfileUpdated?.(p);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [call]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await call('/profile', { method: 'PATCH', body: form });
      onProfileUpdated?.(updated);
      celebrate?.();
      notify('Settings saved!');
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Profile & Preferences"
        title="Settings"
        subtitle="Personalize your names, cities, friendship anniversary, avatars, sidebar mode, and motion preferences."
      />

      <div className="settings-grid">
        <Card padded>
          <h2 style={{ fontSize: '1.5rem', marginBottom: 18 }}>Friendship Profile</h2>
          {loading ? (
            <div style={{ display: 'grid', gap: 14 }}>
              <Skeleton height={44} />
              <Skeleton height={44} />
              <Skeleton height={96} />
            </div>
          ) : (
            <form className="form-grid" onSubmit={handleSave}>
              <div className="form-row-2">
                <Field label="Your name" htmlFor="set-name">
                  <Input
                    id="set-name"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    minLength={2}
                    maxLength={40}
                    required
                  />
                </Field>
                <Field label="Bestie's name" htmlFor="set-bestie">
                  <Input
                    id="set-bestie"
                    value={form.bestieName}
                    onChange={(e) => setForm((f) => ({ ...f, bestieName: e.target.value }))}
                    minLength={1}
                    maxLength={40}
                    required
                  />
                </Field>
              </div>

              <Field
                label="Friendship start date"
                htmlFor="set-since"
                hint="Calculates your Days of Friendship counter on Home."
              >
                <Input
                  id="set-since"
                  type="date"
                  value={form.friendshipStartDate}
                  onChange={(e) => setForm((f) => ({ ...f, friendshipStartDate: e.target.value }))}
                />
              </Field>

              <div className="form-row-2">
                <Field label="Your city" htmlFor="set-city1">
                  <Input
                    id="set-city1"
                    value={form.myCity}
                    onChange={(e) => setForm((f) => ({ ...f, myCity: e.target.value }))}
                    placeholder="e.g. Jakarta"
                    maxLength={80}
                  />
                </Field>
                <Field label="Bestie's city" htmlFor="set-city2">
                  <Input
                    id="set-city2"
                    value={form.bestieCity}
                    onChange={(e) => setForm((f) => ({ ...f, bestieCity: e.target.value }))}
                    placeholder="e.g. Bandung"
                    maxLength={80}
                  />
                </Field>
              </div>

              <Field label="Homepage motto" htmlFor="set-motto">
                <Textarea
                  id="set-motto"
                  value={form.motto}
                  onChange={(e) => setForm((f) => ({ ...f, motto: e.target.value }))}
                  maxLength={240}
                  style={{ minHeight: 84 }}
                />
              </Field>

              <div className="form-row-2">
                <ImageUpload
                  label="Your avatar"
                  value={form.myAvatarUrl}
                  onChange={(url) => setForm((f) => ({ ...f, myAvatarUrl: url }))}
                  token={token}
                  onError={(msg) => notify(msg, 'error')}
                />
                <ImageUpload
                  label="Bestie's avatar"
                  value={form.bestieAvatarUrl}
                  onChange={(url) => setForm((f) => ({ ...f, bestieAvatarUrl: url }))}
                  token={token}
                  onError={(msg) => notify(msg, 'error')}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 8 }}>
                <Button type="submit" disabled={saving}>
                  <Save size={17} /> {saving ? 'Saving...' : 'Save Profile'}
                </Button>
              </div>
            </form>
          )}
        </Card>

        <div style={{ display: 'grid', gap: 18 }}>
          {/* Experience Toggles */}
          <Card padded style={{ background: 'var(--sky-soft)' }}>
            <h2 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Display &amp; Motion</h2>
            <div style={{ display: 'grid', gap: 12 }}>
              <SpringToggle
                checked={sidebarCollapsed}
                onToggle={onToggleSidebar}
                label="Compact Sidebar"
                description="Keep the desktop sidebar collapsed to icons for extra screen width."
              />
              <SpringToggle
                checked={reducedMotion}
                onToggle={onToggleReducedMotion}
                label="Reduced Motion"
                description="Disable spring animations, confetti bursts, and 3D flips."
              />
            </div>
          </Card>

          {/* Account Card */}
          <Card padded style={{ background: 'var(--pink-soft)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
              <div className="avatar-pair">
                <Avatar src={form.myAvatarUrl} name={form.name || 'You'} size={54} />
                <Avatar src={form.bestieAvatarUrl} name={form.bestieName || 'Bestie'} size={54} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem' }}>
                  {form.name || 'You'} &amp; {form.bestieName || 'Bestie'}
                </h3>
                <div style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)', fontWeight: 600 }}>{user?.email}</div>
              </div>
            </div>

            {profile?.joinedAt && (
              <div style={{ marginBottom: 14 }}>
                <Badge tone="paper">Space created {formatLongDate(profile.joinedAt)}</Badge>
              </div>
            )}

            <Button variant="secondary" onClick={onLogout} style={{ width: '100%' }}>
              <LogOut size={17} /> Sign Out
            </Button>
          </Card>

          {/* Security Info */}
          <Card padded style={{ background: 'var(--green-soft)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Shield size={19} strokeWidth={2.3} />
              <h3 style={{ fontSize: '1.15rem' }}>Privacy &amp; Security</h3>
            </div>
            <p style={{ margin: 0, fontSize: '0.94rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
              Protected with bcrypt password hashing and signed JWT auth. All albums, letters, wishes, dates, and
              coupons are private to your account, and AI keys remain strictly on the NestJS server.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
