import { useCallback, useEffect, useState } from 'react';
import { Edit3, Mail, MailOpen, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Textarea,
} from '../components/ui';
import { formatLongDate } from '../utils/dates';

const TONES = {
  blush: { label: 'Rose Pink', color: '#E88EAD' },
  mauve: { label: 'Lavender', color: '#8F79C6' },
  warm: { label: 'Peach Glow', color: '#FFB58E' },
  cream: { label: 'Mint Breeze', color: '#A8D9C2' },
};

const EMPTY_FORM = {
  prompt: '',
  title: '',
  body: '',
  authorName: '',
  envelopeTone: 'blush',
  unlockDate: '',
};

export default function LettersPage({ call, user, notify }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [reading, setReading] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await call('/letters'));
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, authorName: user?.name || '' });
    setFormOpen(true);
  }

  function openEdit(letter) {
    setReading(null);
    setEditing(letter);
    setForm({
      prompt: letter.prompt || '',
      title: letter.title || '',
      body: letter.body || '',
      authorName: letter.authorName || '',
      envelopeTone: letter.envelopeTone || 'blush',
      unlockDate: letter.unlockDate || '',
    });
    setFormOpen(true);
  }

  async function handleOpenLetter(letter) {
    setReading(letter);
    if (!letter.opened) {
      try {
        const updated = await call(`/letters/${letter.id}/open`, { method: 'POST' });
        setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        setReading(updated);
      } catch {
        // still allow reading
      }
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated = await call(`/letters/${editing.id}`, { method: 'PATCH', body: form });
        setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        notify('Letter updated');
      } else {
        const created = await call('/letters', { method: 'POST', body: form });
        setItems((prev) => [created, ...prev]);
        notify('Envelope sealed and saved!');
      }
      setFormOpen(false);
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await call(`/letters/${deleteTarget.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      if (reading?.id === deleteTarget.id) setReading(null);
      setDeleteTarget(null);
      notify('Letter removed');
    } catch {
      // handled
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Notes Across The Miles"
        title="Open When Letters"
        subtitle="Sealed envelopes saved for late nights, tough days, celebrations, and missing each other."
        actions={
          <Button onClick={openCreate}>
            <Plus size={18} /> Write a Letter
          </Button>
        }
      />

      {loading ? (
        <div className="letters-grid">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} padded>
              <Skeleton height={44} width={44} style={{ borderRadius: '50%', marginBottom: 14 }} />
              <Skeleton height={22} width="78%" style={{ marginBottom: 10 }} />
              <Skeleton height={16} width="55%" />
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No envelopes sealed yet"
          description='Write an "Open when you miss me" or "Open on your birthday" letter to keep safe here.'
          action={<Button onClick={openCreate}>Write First Letter</Button>}
        />
      ) : (
        <div className="letters-grid">
          {items.map((letter) => {
            const tone = TONES[letter.envelopeTone] || TONES.blush;
            return (
              <button
                key={letter.id}
                type="button"
                className="envelope-card"
                style={{ '--env-accent': tone.color }}
                onClick={() => handleOpenLetter(letter)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <span className="envelope-seal" aria-hidden="true">
                    {letter.opened ? <MailOpen size={20} strokeWidth={1.9} /> : <Mail size={20} strokeWidth={1.9} />}
                  </span>
                  <Badge tone={letter.opened ? 'mint' : 'rose'}>{letter.opened ? 'Opened' : 'Sealed'}</Badge>
                </div>

                <div>
                  <div className="hand-accent" style={{ fontSize: '1.35rem', color: 'var(--berry)' }}>
                    {letter.prompt}
                  </div>
                  <h3 style={{ fontSize: '1.26rem', marginTop: 4 }}>{letter.title}</h3>
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 14,
                    borderTop: '1.5px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    width: '100%',
                    fontSize: '0.88rem',
                    color: 'var(--text-secondary)',
                    fontWeight: 500,
                  }}
                >
                  <span>{letter.authorName ? `From ${letter.authorName}` : 'With love'}</span>
                  <span>{letter.unlockDate ? formatLongDate(letter.unlockDate) : 'Open anytime'}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Reading Modal */}
      <Modal
        open={Boolean(reading)}
        onClose={() => setReading(null)}
        size="lg"
        title={reading?.title || ''}
        subtitle={reading?.prompt || ''}
        footer={
          reading && (
            <>
              <Button variant="danger" size="sm" onClick={() => setDeleteTarget(reading)}>
                <Trash2 size={15} /> Delete
              </Button>
              <Button variant="secondary" size="sm" onClick={() => openEdit(reading)}>
                <Edit3 size={15} /> Edit Letter
              </Button>
              <Button size="sm" onClick={() => setReading(null)}>
                Close Envelope
              </Button>
            </>
          )
        }
      >
        {reading && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="letter-paper">{reading.body}</div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.92rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="hand-accent" style={{ fontSize: '1.45rem', color: 'var(--berry)' }}>
                {reading.authorName ? `— ${reading.authorName}` : '— always yours'}
              </span>
              {reading.openedAt && <span>Opened on {formatLongDate(reading.openedAt)}</span>}
            </div>
          </div>
        )}
      </Modal>

      {/* Write / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit letter' : 'Write an Open When letter'}
        subtitle="Seal a warm message for a future moment."
      >
        <form className="form-grid" onSubmit={handleSave}>
          <Field label="Envelope prompt" htmlFor="let-prompt">
            <Input
              id="let-prompt"
              value={form.prompt}
              onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
              placeholder="e.g. Open when you miss me at 2 AM"
              maxLength={140}
              required
            />
          </Field>

          <Field label="Letter title" htmlFor="let-title">
            <Input
              id="let-title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. A warm reminder across the miles"
              maxLength={140}
              required
            />
          </Field>

          <Field label="Message" htmlFor="let-body">
            <Textarea
              id="let-body"
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              placeholder="Write your letter here..."
              style={{ minHeight: 170 }}
              maxLength={6000}
              required
            />
          </Field>

          <div className="form-row-2">
            <Field label="Signed by" htmlFor="let-author">
              <Input
                id="let-author"
                value={form.authorName}
                onChange={(e) => setForm((f) => ({ ...f, authorName: e.target.value }))}
                placeholder="Your name"
                maxLength={60}
              />
            </Field>
            <Field label="Envelope accent color" htmlFor="let-tone">
              <Select
                id="let-tone"
                value={form.envelopeTone}
                onChange={(e) => setForm((f) => ({ ...f, envelopeTone: e.target.value }))}
              >
                {Object.entries(TONES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Suggested open date (optional)" htmlFor="let-unlock">
            <Input
              id="let-unlock"
              type="date"
              value={form.unlockDate}
              onChange={(e) => setForm((f) => ({ ...f, unlockDate: e.target.value }))}
            />
          </Field>

          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Sealing...' : editing ? 'Save Changes' : 'Seal Envelope'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Delete this letter?"
        description={`"${deleteTarget?.title}" will be permanently removed.`}
      />
    </div>
  );
}
