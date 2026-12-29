import { useCallback, useEffect, useState } from 'react';
import { Check, Edit3, Heart, Plus, Sparkles, Trash2 } from 'lucide-react';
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
  Select,
  Skeleton,
  Textarea,
} from '../components/ui';

// Maps new vibrant UI labels cleanly to preserved backend categories
const CATEGORIES = [
  { value: 'all', label: 'All Dreams' },
  { value: 'places', label: 'Travel' },
  { value: 'food', label: 'Cafes & Restaurants' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'movies', label: 'Movies' },
  { value: 'activities', label: 'Activities' },
  { value: 'dreams', label: 'Dreams' },
];

const CATEGORY_TONES = {
  places: 'mint',
  food: 'peach',
  shopping: 'rose',
  movies: 'lavender',
  activities: 'butter',
  dreams: 'berry',
};

const PRIORITY_META = {
  high: { label: 'High Priority', tone: 'rose' },
  medium: { label: 'Medium', tone: 'lavender' },
  low: { label: 'Someday', tone: 'neutral' },
};

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'places',
  imageUrl: '',
  estimatedBudget: '',
  priority: 'medium',
};

export default function WishlistPage({ call, token, notify }) {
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
        notify('Dream updated');
      } else {
        const created = await call('/wishlist', { method: 'POST', body: form });
        setItems((prev) => [created, ...prev]);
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
      notify(updated.completed ? 'Dream checked off! ✨' : 'Moved back to upcoming');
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
        subtitle="Places to explore, aesthetic cafes to taste-test, matching finds, movies to stream, and big dreams."
        actions={
          <Button onClick={openCreate}>
            <Plus size={18} /> Add a Dream
          </Button>
        }
      />

      {/* Colorful Progress Card */}
      <Card className="progress-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '1rem', fontWeight: 600 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} style={{ color: 'var(--berry)' }} /> Dreams checked off together
          </span>
          <span>
            <strong style={{ color: 'var(--berry)', fontSize: '1.12rem' }}>{completedCount}</strong> of {items.length}{' '}
            ({pct}%)
          </span>
        </div>
        <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </Card>

      <div className="toolbar-row">
        <FilterTabs options={CATEGORIES} value={category} onChange={setCategory} />
      </div>

      {loading ? (
        <div className="wishlist-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} padded>
              <Skeleton height={150} style={{ marginBottom: 14 }} />
              <Skeleton height={22} width="70%" style={{ marginBottom: 8 }} />
              <Skeleton height={16} width="90%" />
            </Card>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No dreams in this category yet"
          description="Save a cute cafe, trip spot, movie night, or someday wish to look forward to."
          action={<Button onClick={openCreate}>Add First Dream</Button>}
        />
      ) : (
        <div className="wishlist-grid">
          {visible.map((item) => {
            const pr = PRIORITY_META[item.priority] || PRIORITY_META.medium;
            const catTone = CATEGORY_TONES[item.category] || 'rose';
            return (
              <Card key={item.id} interactive className={`wish-card${item.completed ? ' completed' : ''}`}>
                <div className="wish-thumb">
                  {item.imageUrl ? (
                    <img src={resolveMediaUrl(item.imageUrl)} alt={item.title} />
                  ) : (
                    <Heart size={30} strokeWidth={1.7} />
                  )}
                  <span style={{ position: 'absolute', left: 12, top: 12 }}>
                    <Badge tone={catTone}>{labelForCat(item.category)}</Badge>
                  </span>
                </div>

                <div className="wish-body">
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <h3 className="wish-title">{item.title}</h3>
                    <button
                      type="button"
                      className={`check-btn${item.completed ? ' checked' : ''}`}
                      onClick={() => handleToggle(item)}
                      aria-label={item.completed ? 'Mark incomplete' : 'Mark completed'}
                    >
                      {item.completed && <Check size={16} strokeWidth={2.5} />}
                    </button>
                  </div>

                  {item.description && (
                    <p style={{ margin: 0, fontSize: '0.96rem', color: 'var(--text-secondary)', flex: 1 }}>
                      {item.description}
                    </p>
                  )}

                  <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                    <Badge tone={pr.tone}>{pr.label}</Badge>
                    {item.estimatedBudget && <Badge tone="butter">{item.estimatedBudget}</Badge>}
                    <Badge tone={item.completed ? 'mint' : 'peach'}>{item.completed ? 'Completed' : 'Upcoming'}</Badge>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 12,
                      borderTop: '1.5px solid var(--border)',
                    }}
                  >
                    <Button variant={item.completed ? 'secondary' : 'soft'} size="sm" onClick={() => handleToggle(item)}>
                      {item.completed ? 'Undo Complete' : 'Mark Completed'}
                    </Button>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <Button variant="ghost" icon onClick={() => openEdit(item)} aria-label="Edit wish">
                        <Edit3 size={16} />
                      </Button>
                      <Button variant="ghost" icon onClick={() => setDeleteTarget(item)} aria-label="Delete wish">
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit dream' : 'Add to Our Dream List'}
        subtitle="Something fun to explore, eat, watch, or celebrate together."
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
              <Select
                id="wish-cat"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {CATEGORIES.filter((c) => c.value !== 'all').map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Priority" htmlFor="wish-pri">
              <Select
                id="wish-pri"
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
              >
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
