import { useCallback, useEffect, useState } from 'react';
import { Check, Edit3, Gift, Plus, Ticket, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  FilterTabs,
  Input,
  Modal,
  PageHeader,
  Skeleton,
  Textarea,
} from '../components/ui';
import { formatShortDate } from '../utils/dates';

const FILTER_OPTIONS = [
  { value: 'all', label: 'All Coupons' },
  { value: 'available', label: 'Available' },
  { value: 'redeemed', label: 'Redeemed' },
];

const COUPON_PALETTES = [
  { bg: '#FDE9F0', border: '#E88EAD' }, // Rose Pink
  { bg: '#EFEAFC', border: '#B7A4E8' }, // Lavender
  { bg: '#FFF0E5', border: '#FFB58E' }, // Peach
  { bg: '#FEF8DE', border: '#F6D978' }, // Butter Yellow
  { bg: '#E9F7F0', border: '#A8D9C2' }, // Mint
];

const EMPTY_FORM = {
  emoji: '🧋',
  title: '',
  description: '',
};

export default function CouponsPage({ call, notify }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await call('/coupons'));
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    load();
  }, [load]);

  const availableCount = items.filter((c) => !c.redeemed).length;
  const visible = items.filter((c) => {
    if (filter === 'available') return !c.redeemed;
    if (filter === 'redeemed') return c.redeemed;
    return true;
  });

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  }

  function openEdit(coupon) {
    setEditing(coupon);
    setForm({
      emoji: coupon.emoji || '🎁',
      title: coupon.title || '',
      description: coupon.description || '',
    });
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated = await call(`/coupons/${editing.id}`, { method: 'PATCH', body: form });
        setItems((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        notify('Coupon updated');
      } else {
        const created = await call('/coupons', { method: 'POST', body: form });
        setItems((prev) => [created, ...prev]);
        notify('New coupon added to your book!');
      }
      setFormOpen(false);
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  }

  async function handleRedeem(coupon) {
    try {
      const updated = await call(`/coupons/${coupon.id}/redeem`, { method: 'POST' });
      setItems((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      notify('Coupon redeemed — go claim your prize!');
    } catch {
      // handled
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await call(`/coupons/${deleteTarget.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
      notify('Coupon removed');
    } catch {
      // handled
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Redeemable Anytime"
        title="Bestie Coupons"
        subtitle={
          loading
            ? 'Opening your coupon book...'
            : `${availableCount} of ${items.length} coupons ready to redeem. No expiry date, no refunds on hugs.`
        }
        actions={
          <Button onClick={openCreate}>
            <Plus size={18} /> Add Coupon
          </Button>
        }
      />

      <div className="toolbar-row">
        <FilterTabs options={FILTER_OPTIONS} value={filter} onChange={setFilter} />
        <Badge tone="berry">
          <Gift size={14} /> {availableCount} Ready to Redeem
        </Badge>
      </div>

      {loading ? (
        <div className="coupons-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} padded>
              <Skeleton height={24} width="65%" style={{ marginBottom: 10 }} />
              <Skeleton height={18} width="90%" style={{ marginBottom: 16 }} />
              <Skeleton height={38} width={130} />
            </Card>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={filter === 'all' ? 'Your coupon book is empty' : `No ${filter} coupons`}
          description="Create fun, heartfelt vouchers — boba runs, 2 AM rant calls, or photographer duty."
          action={filter === 'all' && <Button onClick={openCreate}>Create First Coupon</Button>}
        />
      ) : (
        <div className="coupons-grid">
          {visible.map((c, idx) => {
            const pal = COUPON_PALETTES[idx % COUPON_PALETTES.length];
            return (
              <article
                key={c.id}
                className={`coupon-ticket${c.redeemed ? ' redeemed' : ''}`}
                style={{ '--coupon-bg': pal.bg, '--coupon-border': pal.border }}
              >
                <div className="coupon-stub" aria-hidden="true">
                  <span>{c.emoji}</span>
                </div>

                <div className="coupon-body">
                  <div className="coupon-content">
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                      <h3 style={{ fontSize: '1.26rem', overflowWrap: 'anywhere' }}>{c.title}</h3>
                      {c.redeemed ? (
                        <span className="coupon-stamp">REDEEMED</span>
                      ) : (
                        <Badge tone="mint">Available</Badge>
                      )}
                    </div>
                    {c.description && (
                      <p style={{ margin: '8px 0 0', fontSize: '0.96rem', color: 'var(--text-secondary)', overflowWrap: 'anywhere' }}>
                        {c.description}
                      </p>
                    )}
                    {c.redeemed && c.redeemedAt && (
                      <div style={{ marginTop: 8, fontSize: '0.86rem', color: 'var(--berry)', fontWeight: 600 }}>
                        Redeemed on {formatShortDate(c.redeemedAt)}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 'auto', paddingTop: 12 }}>
                    {!c.redeemed && (
                      <Button size="sm" onClick={() => handleRedeem(c)}>
                        <Check size={16} /> Redeem Now
                      </Button>
                    )}
                    <Button variant="secondary" size="sm" onClick={() => openEdit(c)}>
                      <Edit3 size={15} /> Edit
                    </Button>
                    <Button variant="ghost" icon onClick={() => setDeleteTarget(c)} aria-label="Delete coupon">
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit coupon' : 'Create a new coupon'}
        subtitle="Add a playful promise your bestie can redeem anytime."
      >
        <form className="form-grid" onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: '104px 1fr', gap: 14 }}>
            <Field label="Emoji" htmlFor="cpn-emoji">
              <Input
                id="cpn-emoji"
                value={form.emoji}
                onChange={(e) => setForm((f) => ({ ...f, emoji: e.target.value }))}
                maxLength={8}
                required
                style={{ textAlign: 'center', fontSize: '1.4rem' }}
              />
            </Field>
            <Field label="Coupon title" htmlFor="cpn-title">
              <Input
                id="cpn-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. One Iced Matcha, No Questions Asked"
                maxLength={80}
                required
              />
            </Field>
          </div>

          <Field label="Fine print" htmlFor="cpn-desc">
            <Textarea
              id="cpn-desc"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Add the sweet or funny terms & conditions..."
              maxLength={300}
            />
          </Field>

          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add to Book'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Delete this coupon?"
        description={`"${deleteTarget?.title}" will be permanently removed from your coupon book.`}
      />
    </div>
  );
}
