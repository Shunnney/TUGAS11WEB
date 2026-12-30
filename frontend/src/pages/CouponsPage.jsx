import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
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
  ScrollReveal,
  Skeleton,
  Textarea,
} from '../components/ui';
import { formatShortDate } from '../utils/dates';

const FILTER_OPTIONS = [
  { value: 'all', label: 'All Coupons', color: 'var(--lemon)' },
  { value: 'available', label: 'Available', color: 'var(--green)' },
  { value: 'redeemed', label: 'Redeemed', color: 'var(--pink)' },
];

const TICKET_COLORS = ['var(--sky)', 'var(--mango)', 'var(--pink)', 'var(--green)', 'var(--lemon)'];

const EMPTY_FORM = {
  emoji: '🧋',
  title: '',
  description: '',
};

export default function CouponsPage({ call, user, notify, celebrate }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [justRedeemedId, setJustRedeemedId] = useState(null);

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
        notify('Coupon updated!');
      } else {
        const created = await call('/coupons', { method: 'POST', body: form });
        setItems((prev) => [created, ...prev]);
        celebrate?.();
        notify('New coupon printed into your book!');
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
      setJustRedeemedId(updated.id);
      celebrate?.('stamp');
      notify('REDEEMED! Go collect your bestie treat!');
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
        eyebrow="Perforated Bestie Vouchers"
        title="Bestie Coupons"
        subtitle={
          loading
            ? 'Opening your coupon book...'
            : `${availableCount} of ${items.length} coupons ready to redeem. No expiry date, no refunds on hugs!`
        }
        actions={
          <Button onClick={openCreate}>
            <Plus size={18} /> Print New Coupon
          </Button>
        }
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 24 }}>
        <FilterTabs options={FILTER_OPTIONS} value={filter} onChange={setFilter} layoutGroup="coupon-tabs" />
        <Badge tone="orange-red">
          <Gift size={15} /> {availableCount} Ready to Redeem
        </Badge>
      </div>

      {loading ? (
        <div className="coupons-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} padded>
              <Skeleton height={24} width="65%" style={{ marginBottom: 10 }} />
              <Skeleton height={18} width="90%" style={{ marginBottom: 16 }} />
              <Skeleton height={40} width={140} />
            </Card>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={filter === 'all' ? 'Your coupon book is empty' : `No ${filter} coupons`}
          description="Print playful vouchers — boba runs, 2 AM rant calls, or official photographer duty!"
          action={filter === 'all' && <Button onClick={openCreate}>Create First Coupon</Button>}
        />
      ) : (
        <div className="coupons-grid">
          {visible.map((c, idx) => (
            <ScrollReveal key={c.id} delay={Math.min(idx * 0.04, 0.2)}>
              <div className="ticket-wrap">
                <article
                  className="ticket-card"
                  style={{ '--ticket-color': TICKET_COLORS[idx % TICKET_COLORS.length] }}
                >
                <div className="ticket-stub" aria-hidden="true">
                  <span className="ticket-stub-kicker">Voucher</span>
                  <span className="ticket-stub-emoji" style={{ opacity: c.redeemed ? 0.55 : 1 }}>
                    {c.emoji}
                  </span>
                  <span className="ticket-stub-serial">NO. {String(idx + 1).padStart(2, '0')}</span>
                </div>

                <span className="ticket-tear" aria-hidden="true" />

                <div className="ticket-body">
                  <div className="ticket-header-meta">
                    <span className="ticket-brand-tag">Us Homie · Bestie Pass</span>
                    {c.redeemed ? (
                      <motion.span
                        className="redeemed-ink-stamp"
                        initial={justRedeemedId === c.id ? { scale: 2.3, opacity: 0, rotate: -22 } : false}
                        animate={{ scale: 1, opacity: 1, rotate: -9 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                      >
                        REDEEMED
                      </motion.span>
                    ) : (
                      <Badge tone="green">Valid</Badge>
                    )}
                  </div>

                  <h3 style={{ fontSize: '1.26rem', overflowWrap: 'anywhere' }}>{c.title}</h3>

                  {c.description && (
                    <p style={{ margin: 0, fontSize: '0.98rem', color: 'var(--ink-secondary)', fontWeight: 500, overflowWrap: 'anywhere' }}>
                      {c.description}
                    </p>
                  )}

                  {c.createdByName && (
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                      Made by {c.userId === user?.id ? `${c.createdByName} (You)` : c.createdByName}
                    </div>
                  )}

                  {c.redeemed && c.redeemedAt && (
                    <div className="hand" style={{ fontSize: '1.28rem', color: 'var(--orange-red-deep)' }}>
                      Redeemed on {formatShortDate(c.redeemedAt)}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 'auto', paddingTop: 12, flexWrap: 'wrap' }}>
                    {!c.redeemed && (
                      <Button size="sm" onClick={() => handleRedeem(c)}>
                        <Check size={16} /> Redeem Coupon
                      </Button>
                    )}
                    {c.userId === user?.id && (
                      <>
                        <Button variant="secondary" size="sm" onClick={() => openEdit(c)}>
                          <Edit3 size={15} /> Edit
                        </Button>
                        <Button variant="danger" icon onClick={() => setDeleteTarget(c)} aria-label="Delete coupon">
                          <Trash2 size={16} />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                </article>
              </div>
            </ScrollReveal>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Coupon' : 'Print a New Coupon'}
        subtitle="Add a sweet or funny promise your bestie can redeem anytime."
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
                style={{ textAlign: 'center', fontSize: '1.45rem' }}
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
              placeholder="Write the fun terms & conditions..."
              maxLength={300}
            />
          </Field>
          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Printing...' : editing ? 'Save Changes' : 'Add to Book'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Tear up this coupon?"
        description={`"${deleteTarget?.title}" will be permanently removed from your coupon book.`}
      />
    </div>
  );
}
