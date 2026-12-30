import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Edit3, Heart, Plus, Trash2 } from 'lucide-react';
import { resolveMediaUrl } from '../api';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  FilterTabs,
  ImageUpload,
  Input,
  Modal,
  PageHeader,
  ScrollReveal,
  Select,
  Skeleton,
  Textarea,
} from '../components/ui';

const CATEGORIES = [
  { value: 'all', label: 'All Dreams', color: 'var(--lemon)' },
  { value: 'places', label: 'Travel', color: 'var(--sky)' },
  { value: 'food', label: 'Cafes & Restaurants', color: 'var(--mango)' },
  { value: 'shopping', label: 'Shopping', color: 'var(--pink)' },
  { value: 'movies', label: 'Movies', color: 'var(--chartreuse)' },
  { value: 'activities', label: 'Activities', color: 'var(--green)' },
  { value: 'dreams', label: 'Dreams', color: 'var(--lemon)' },
];

const CAT_BADGE_TONE = {
  places: 'sky',
  food: 'mango',
  shopping: 'pink',
  movies: 'chartreuse',
  activities: 'green',
  dreams: 'lemon',
};

const PRIORITY_META = {
  high: { label: 'High Priority', tone: 'orange-red' },
  medium: { label: 'Medium', tone: 'sky' },
  low: { label: 'Someday', tone: 'paper' },
};

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'places',
  imageUrl: '',
  estimatedBudget: '',
  priority: 'medium',
};

export default function WishlistPage({ call, token, notify, celebrate }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await call('/wishlist'));
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = category === 'all' ? items : items.filter((i) => i.category === category);
  const completedCount = items.filter((i) => i.completed).length;
  const pct = items.length ? Math.round((completedCount / items.length) * 100) : 0;

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, category: category === 'all' ? 'places' : category });
    setFormOpen(true);
  }

  function openEdit(item) {
    setEditing(item);
    setForm({
      title: item.title || '',
      description: item.description || '',
      category: item.category || 'places',
      imageUrl: item.imageUrl || '',
      estimatedBudget: item.estimatedBudget || '',
      priority: item.priority || 'medium',
    });
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated = await call(`/wishlist/${editing.id}`, { method: 'PATCH', body: form });
        setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        notify('Dream updated!');
      } else {
        const created = await call('/wishlist', { method: 'POST', body: form });
        setItems((prev) => [created, ...prev]);
        celebrate?.();
        notify('Added to Our Dream List!');
      }
      setFormOpen(false);
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item) {
    try {
      const updated = await call(`/wishlist/${item.id}/toggle`, { method: 'PATCH' });
      setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      if (updated.completed) {
        celebrate?.();
        notify('Woohoo! Dream checked off!');
      } else {
        notify('Moved back to upcoming');
      }
    } catch {
      // handled
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await call(`/wishlist/${deleteTarget.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      setDeleteTarget(null);
      notify('Removed from Dream List');
    } catch {
      // handled
    } finally {
      setDeleting(false);
    }
  }

  const labelForCat = (val) => CATEGORIES.find((c) => c.value === val)?.label || val;

  return (
    <div>
      <PageHeader
        eyebrow="Bucket List Together"
        title="Our Dream List"
        subtitle="Collect cute cafes, trips, matching finds, movies, and activities—then pop them off one by one!"
        actions={
          <Button onClick={openCreate}>
            <Plus size={18} /> Add a Dream
          </Button>
        }
      />

      {/* Bold Color-Block Progress Bar */}
      <Card padded style={{ background: 'var(--lemon)', marginBottom: 22, padding: '18px 22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800, marginBottom: 10, fontSize: '1.04rem' }}>
          <span>Dreams completed together</span>
          <span>
            {completedCount} / {items.length} ({pct}%)
          </span>
        </div>
        <div
          style={{
            height: 16,
            borderRadius: 999,
            background: 'var(--white)',
            border: '2px solid var(--ink)',
            overflow: 'hidden',
          }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{ height: '100%', background: 'var(--green)', borderRight: pct > 0 ? '2px solid var(--ink)' : 'none' }}
          />
        </div>
      </Card>

      <div style={{ marginBottom: 24 }}>
        <FilterTabs options={CATEGORIES} value={category} onChange={setCategory} layoutGroup="wishlist-tabs" />
      </div>

      {loading ? (
        <div className="wishlist-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} padded>
              <Skeleton height={160} style={{ marginBottom: 14 }} />
              <Skeleton height={22} width="70%" style={{ marginBottom: 8 }} />
              <Skeleton height={16} width="90%" />
            </Card>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No dreams in this category yet"
          description="Save a cafe, trip, movie night, or someday wish to look forward to together."
          action={<Button onClick={openCreate}>Add First Dream</Button>}
        />
      ) : (
        <div className="wishlist-grid">
          {visible.map((item, idx) => {
            const pr = PRIORITY_META[item.priority] || PRIORITY_META.medium;
            const catTone = CAT_BADGE_TONE[item.category] || 'sky';
            return (
              <ScrollReveal key={item.id} delay={Math.min(idx * 0.04, 0.2)}>
                <Card
                  interactive
                  style={{
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                    background: item.completed ? 'var(--green-soft)' : 'var(--paper)',
                  }}
                >
                  <div
                    style={{
                      height: 180,
                      borderBottom: '2px solid var(--ink)',
                      background: `var(--${catTone === 'orange-red' ? 'pink' : catTone}-soft, var(--sky-soft))`,
                      position: 'relative',
                      display: 'grid',
                      placeItems: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {item.imageUrl ? (
                      <img src={resolveMediaUrl(item.imageUrl)} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <Heart size={34} strokeWidth={2} />
                    )}
                    <span style={{ position: 'absolute', left: 12, top: 12 }}>
                      <Badge tone={catTone}>{labelForCat(item.category)}</Badge>
                    </span>
                  </div>

                  <div style={{ padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                      <h3
                        style={{
                          fontSize: '1.24rem',
                          textDecoration: item.completed ? 'line-through' : 'none',
                        }}
                      >
                        {item.title}
                      </h3>

                      {/* Animated SVG Check-Draw Checkbox */}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.86 }}
                        onClick={() => handleToggle(item)}
                        aria-label={item.completed ? 'Mark incomplete' : 'Mark completed'}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 9,
                          border: '2px solid var(--ink)',
                          background: item.completed ? 'var(--green)' : 'var(--white)',
                          boxShadow: '2px 2px 0px var(--ink)',
                          display: 'grid',
                          placeItems: 'center',
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                          <motion.path
                            d="M5 13l4 4L19 7"
                            initial={false}
                            animate={{ pathLength: item.completed ? 1 : 0, opacity: item.completed ? 1 : 0 }}
                            transition={{ duration: 0.25 }}
                          />
                        </svg>
                      </motion.button>
                    </div>

                    {item.description && (
                      <p style={{ margin: 0, fontSize: '0.98rem', color: 'var(--ink-secondary)', flex: 1 }}>
                        {item.description}
                      </p>
                    )}

                    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                      <Badge tone={pr.tone}>{pr.label}</Badge>
                      {item.estimatedBudget && <Badge tone="lemon">{item.estimatedBudget}</Badge>}
                      <Badge tone={item.completed ? 'green' : 'pink'}>{item.completed ? 'Completed!' : 'Upcoming'}</Badge>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '2px solid var(--ink)' }}>
                      <Button variant={item.completed ? 'secondary' : 'green'} size="sm" onClick={() => handleToggle(item)}>
                        {item.completed ? 'Undo Complete' : 'Mark Done'}
                      </Button>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Button variant="secondary" icon onClick={() => openEdit(item)} aria-label="Edit wish">
                          <Edit3 size={16} />
                        </Button>
                        <Button variant="danger" icon onClick={() => setDeleteTarget(item)} aria-label="Delete wish">
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              </ScrollReveal>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Dream' : 'Add to Our Dream List'}
        subtitle="Something fun to explore, taste, watch, or celebrate together."
      >
        <form className="form-grid" onSubmit={handleSave}>
          <ImageUpload
            label="Photo (optional)"
            value={form.imageUrl}
            onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
            token={token}
            onError={(msg) => notify(msg, 'error')}
          />
          <Field label="Title" htmlFor="wish-title">
            <Input
              id="wish-title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Matcha & strawberry cake cafe hop"
              maxLength={120}
              required
            />
          </Field>
          <Field label="Description" htmlFor="wish-desc">
            <Textarea
              id="wish-desc"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Notes, neighborhood, or why we want to do this..."
              maxLength={600}
            />
          </Field>
          <div className="form-row-2">
            <Field label="Category" htmlFor="wish-cat">
              <Select id="wish-cat" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.filter((c) => c.value !== 'all').map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Priority" htmlFor="wish-pri">
              <Select id="wish-pri" value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
                <option value="high">High Priority</option>
                <option value="medium">Medium</option>
                <option value="low">Someday</option>
              </Select>
            </Field>
          </div>
          <Field label="Estimated budget (optional)" htmlFor="wish-budget">
            <Input
              id="wish-budget"
              value={form.estimatedBudget}
              onChange={(e) => setForm((f) => ({ ...f, estimatedBudget: e.target.value }))}
              placeholder="e.g. Rp 150k / $25 / Free"
              maxLength={60}
            />
          </Field>
          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add to Dream List'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Remove this dream?"
        description={`"${deleteTarget?.title}" will be removed from Our Dream List.`}
      />
    </div>
  );
}
