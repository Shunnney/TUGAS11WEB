import { useEffect, useState } from 'react';
import { LogOut, Save, Shield } from 'lucide-react';
import {
  Avatar,
  Button,
  Card,
  Field,
  ImageUpload,
  Input,
  PageHeader,
  Skeleton,
  Textarea,
} from '../components/ui';
import { formatLongDate } from '../utils/dates';

export default function SettingsPage({ call, token, user, profile, onProfileUpdated, onLogout, notify }) {
  const [loading, setLoading] = useState(!profile);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: profile?.name || user?.name || '',
    bestieName: profile?.bestieName || 'My Bestie',
    friendshipStartDate: profile?.friendshipStartDate || '',
    myCity: profile?.myCity || '',
    bestieCity: profile?.bestieCity || '',
    motto: profile?.motto || 'Making memories, planning adventures, and finding new places together.',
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
      notify('Profile settings saved!');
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
        subtitle="Personalize your names, cities, friendship start date, motto, and profile photos."
      />

      <div className="settings-grid">
        <Card padded>
          <h2 style={{ fontSize: '1.45rem', marginBottom: 18 }}>Friendship Profile</h2>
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
                hint="Powers your Days of Friendship counter on the Home Dashboard."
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

              <Field label="Homepage subtitle / motto" htmlFor="set-motto">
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
          <Card padded>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
              <div className="avatar-pair">
                <Avatar src={form.myAvatarUrl} name={form.name || 'You'} size={54} />
                <Avatar src={form.bestieAvatarUrl} name={form.bestieName || 'Bestie'} size={54} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem' }}>
                  {form.name || 'You'} &amp; {form.bestieName || 'Bestie'}
                </h3>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{user?.email}</div>
              </div>
            </div>

            {profile?.joinedAt && (
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
                Space created on {formatLongDate(profile.joinedAt)}
              </div>
            )}

            <Button variant="secondary" onClick={onLogout} style={{ width: '100%' }}>
              <LogOut size={17} /> Sign Out
            </Button>
          </Card>

          <Card padded style={{ background: 'var(--mint-tint)', borderColor: 'rgba(168, 217, 194, 0.7)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Shield size={18} style={{ color: 'var(--mint-deep)' }} />
              <h3 style={{ fontSize: '1.15rem' }}>Privacy &amp; Security</h3>
            </div>
            <p style={{ margin: 0, fontSize: '0.93rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
              Protected with bcrypt password hashing and signed JWT sessions. All photo albums, wishlists, letters,
              calendar events, and coupons are private to your account, and AI / Places API keys remain strictly on the
              NestJS backend.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
