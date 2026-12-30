import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Edit3, Heart, Mail, MailOpen, Plus, Trash2, X } from 'lucide-react';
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
  ScrollReveal,
  Select,
  Skeleton,
  SPRING_SNAPPY,
  Textarea,
} from '../components/ui';
import { formatLongDate } from '../utils/dates';

const TONES = {
  blush: { label: 'Bubblegum Pink', color: 'var(--pink)', pocket: '#F59CC7' },
  mauve: { label: 'Sky Blue', color: 'var(--sky)', pocket: '#2AA3E2' },
  warm: { label: 'Mango Orange', color: 'var(--mango)', pocket: '#F08E1E' },
  cream: { label: 'Fresh Green', color: 'var(--green)', pocket: '#57C967' },
};

const FALLBACK_TONES = [TONES.blush, TONES.mauve, TONES.warm, TONES.cream];

const EMPTY_FORM = {
  prompt: '',
  title: '',
  body: '',
  authorName: '',
  envelopeTone: 'blush',
  unlockDate: '',
};

function isReducedMotion() {
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.reducedMotion === 'true'
  );
}

export default function LettersPage({ call, user, notify, celebrate }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // 4-Stage Envelope Opening Choreography: 'idle' | 'seal-pop' | 'flap-open' | 'letter-slide' | 'reading' | 'closing-slide' | 'closing-flap'
  const [activeLetter, setActiveLetter] = useState(null);
  const [activeTone, setActiveTone] = useState(TONES.blush);
  const [stage, setStage] = useState('idle');
  const timersRef = useRef([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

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
    clearTimers();
    setActiveLetter(null);
    setStage('idle');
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

  // Trigger 4-stage sequence: Seal Pop -> 3D Flap Hinge Open -> Letter Slides Out -> Read View
  async function handleOpenLetter(letter, idx) {
    clearTimers();
    const tone = TONES[letter.envelopeTone] || FALLBACK_TONES[idx % FALLBACK_TONES.length];
    setActiveLetter(letter);
    setActiveTone(tone);

    if (isReducedMotion()) {
      setStage('reading');
    } else {
      setStage('seal-pop');
      timersRef.current.push(setTimeout(() => setStage('flap-open'), 240));
      timersRef.current.push(setTimeout(() => setStage('letter-slide'), 620));
      timersRef.current.push(setTimeout(() => setStage('reading'), 1140));
    }

    if (!letter.opened) {
      try {
        const updated = await call(`/letters/${letter.id}/open`, { method: 'POST' });
        setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        setActiveLetter(updated);
      } catch {
        // still allow reading
      }
    }
  }

  // Reverse close sequence: Read View -> Letter Tucks In -> Flap Folds Shut -> Dismiss
  const handleCloseLetter = useCallback(() => {
    clearTimers();
    if (!activeLetter) return;
    if (isReducedMotion() || stage !== 'reading') {
      setActiveLetter(null);
      setStage('idle');
      return;
    }
    setStage('closing-slide');
    timersRef.current.push(setTimeout(() => setStage('closing-flap'), 360));
    timersRef.current.push(
      setTimeout(() => {
        setActiveLetter(null);
        setStage('idle');
      }, 760),
    );
  }, [activeLetter, stage, clearTimers]);

  useEffect(() => {
    if (!activeLetter) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !deleteTarget) handleCloseLetter();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [activeLetter, deleteTarget, handleCloseLetter]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated = await call(`/letters/${editing.id}`, { method: 'PATCH', body: form });
        setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        notify('Letter updated!');
      } else {
        const created = await call('/letters', { method: 'POST', body: form });
        setItems((prev) => [created, ...prev]);
        celebrate?.('soft');
        notify('Envelope sealed with a sticker!');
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
      if (activeLetter?.id === deleteTarget.id) {
        clearTimers();
        setActiveLetter(null);
        setStage('idle');
      }
      setDeleteTarget(null);
      notify('Letter removed');
    } catch {
      // handled
    } finally {
      setDeleting(false);
    }
  }

  const flapIsOpen = stage === 'flap-open' || stage === 'letter-slide' || stage === 'closing-slide';
  const sealIsPopped = stage !== 'closing-flap' && stage !== 'idle';
  const letterIsUp = stage === 'letter-slide';
  const paragraphs = (activeLetter?.body || '').split(/\n+/).filter(Boolean);

  return (
    <div>
      <PageHeader
        eyebrow="Sealed Keepsake Envelopes"
        title="Open When Letters"
        subtitle="Tap any color-blocked envelope to pop the seal, hinge the flap open, and slide the stationery letter out."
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
          description='Write an "Open when you miss me", "Open when you need encouragement", or birthday note to keep here.'
          action={<Button onClick={openCreate}>Write First Letter</Button>}
        />
      ) : (
        <div className="letters-grid">
          {items.map((letter, idx) => {
            const tone = TONES[letter.envelopeTone] || FALLBACK_TONES[idx % FALLBACK_TONES.length];
            return (
              <ScrollReveal key={letter.id} delay={Math.min(idx * 0.05, 0.2)}>
                <motion.button
                  type="button"
                  className="envelope-box"
                  style={{ '--env-bg': tone.color }}
                  whileHover="hover"
                  whileTap={{ scale: 0.97 }}
                  variants={{
                    hover: { y: -6, rotate: idx % 2 === 0 ? -1.1 : 1.1 },
                  }}
                  transition={SPRING_SNAPPY}
                  onClick={() => handleOpenLetter(letter, idx)}
                >
                  <div className="envelope-flap" aria-hidden="true" />
                  <motion.div
                    className="envelope-seal-badge"
                    aria-hidden="true"
                    variants={{
                      hover: {
                        rotate: [0, -14, 14, -8, 0],
                        scale: [1, 1.14, 1.08],
                        transition: { duration: 0.45 },
                      },
                    }}
                  >
                    {letter.opened ? <MailOpen size={20} strokeWidth={2.3} /> : <Heart size={20} strokeWidth={2.3} />}
                  </motion.div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <Badge tone="paper">{letter.opened ? 'Opened' : 'Sealed'}</Badge>
                    <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                      {letter.unlockDate ? formatLongDate(letter.unlockDate) : 'Open anytime'}
                    </span>
                  </div>

                  <div>
                    <div className="hand" style={{ fontSize: '1.45rem', color: 'var(--ink)' }}>
                      {letter.prompt}
                    </div>
                    <h3 style={{ fontSize: '1.3rem', marginTop: 4 }}>{letter.title}</h3>
                  </div>

                  <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '2px dashed var(--ink)', fontWeight: 700, fontSize: '0.92rem' }}>
                    {letter.authorName ? `From ${letter.authorName}` : 'From your bestie'} · Tap to open
                  </div>
                </motion.button>
              </ScrollReveal>
            );
          })}
        </div>
      )}

      {/* ====================================================================
          4-STAGE ANIMATED ENVELOPE OPENING & READING THEATRE
          ==================================================================== */}
      <AnimatePresence>
        {activeLetter && (
          <motion.div
            className="env-theatre-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={activeLetter.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget && stage === 'reading') handleCloseLetter();
            }}
          >
            {stage !== 'reading' ? (
              /* STAGES 1–3 & REVERSE CLOSE: 3D Envelope with Seal Pop + Hinged Flap + Rising Letter */
              <motion.div
                key="envelope-stage"
                className="env-3d-stage"
                initial={{ scale: 0.86, y: 24, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                transition={SPRING_SNAPPY}
              >
                <div className="env-3d-body" style={{ '--env-color': activeTone.color, '--env-pocket': activeTone.pocket }}>
                  {/* Layer 1: Back Interior Wall */}
                  <div className="env-back-wall" />

                  {/* Layer 2: Folded Stationery Sheet Sliding Out From Inside Pocket */}
                  <motion.div
                    className="env-rising-sheet"
                    initial={{ y: 42, scale: 0.94 }}
                    animate={{
                      y: letterIsUp ? -115 : stage === 'closing-slide' ? 28 : 42,
                      scale: letterIsUp ? 1.02 : 0.94,
                    }}
                    transition={{ type: 'spring', stiffness: 210, damping: 22 }}
                  >
                    <div className="hand" style={{ fontSize: '1.35rem', color: 'var(--orange-red-deep)' }}>
                      {activeLetter.prompt}
                    </div>
                    <h3 style={{ fontSize: '1.25rem', margin: '4px 0 8px' }}>{activeLetter.title}</h3>
                    <div style={{ height: 6, width: '78%', background: 'var(--canvas)', borderRadius: 4, marginBottom: 6 }} />
                    <div style={{ height: 6, width: '92%', background: 'var(--canvas)', borderRadius: 4, marginBottom: 6 }} />
                    <div style={{ height: 6, width: '64%', background: 'var(--canvas)', borderRadius: 4 }} />
                  </motion.div>

                  {/* Layer 3: Front V-Pocket (Always stays in front of rising letter!) */}
                  <div className="env-front-pocket" />

                  {/* Layer 4: 3D Hinged Top Flap (Folds upward & backward around top edge) */}
                  <motion.div
                    className="env-top-flap"
                    initial={{ rotateX: 0 }}
                    animate={{
                      rotateX: flapIsOpen ? 180 : 0,
                      zIndex: flapIsOpen ? 1 : 6,
                    }}
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  />

                  {/* Layer 5: Circular Sticker Seal (Pops off in Stage 1, returns on close) */}
                  <motion.div
                    className="env-seal-3d"
                    initial={{ scale: 1, rotate: 0, opacity: 1 }}
                    animate={
                      sealIsPopped
                        ? { scale: [1, 1.38, 0], rotate: [0, -16, 26], opacity: [1, 1, 0] }
                        : { scale: 1, rotate: 0, opacity: 1 }
                    }
                    transition={{ duration: 0.28 }}
                  >
                    <Heart size={24} strokeWidth={2.4} />
                  </motion.div>
                </div>

                <div style={{ textAlign: 'center', marginTop: 22 }}>
                  <Badge tone="lemon">
                    {stage === 'seal-pop'
                      ? 'Popping seal...'
                      : stage === 'flap-open'
                        ? 'Opening envelope...'
                        : stage === 'letter-slide'
                          ? 'Sliding letter out...'
                          : 'Tucking letter safely back in...'}
                  </Badge>
                </div>
              </motion.div>
            ) : (
              /* STAGE 4: Expanded High-Contrast Stationery Read View with Staggered Lines */
              <motion.div
                key="reading-stage"
                className="env-read-card"
                initial={{ opacity: 0, y: 42, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 28, scale: 0.94 }}
                transition={SPRING_SNAPPY}
              >
                <div className="modal-header">
                  <div>
                    <Badge tone="lemon" className="read-prompt-badge">
                      {activeLetter.prompt}
                    </Badge>
                    <h2 className="modal-title" style={{ marginTop: 8 }}>
                      {activeLetter.title}
                    </h2>
                  </div>
                  <Button variant="secondary" icon onClick={handleCloseLetter} aria-label="Tuck letter back in">
                    <X size={20} />
                  </Button>
                </div>

                <div className="letter-stationery">
                  {paragraphs.length > 0 ? (
                    paragraphs.map((line, i) => (
                      <motion.p
                        key={i}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(i * 0.06, 0.35), duration: 0.26 }}
                        style={{ margin: i === paragraphs.length - 1 ? 0 : '0 0 14px' }}
                      >
                        {line}
                      </motion.p>
                    ))
                  ) : (
                    <p style={{ margin: 0 }}>{activeLetter.body}</p>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, flexWrap: 'wrap', gap: 10 }}>
                  <span className="hand" style={{ fontSize: '1.7rem', color: 'var(--orange-red-deep)' }}>
                    {activeLetter.authorName ? `— ${activeLetter.authorName}` : '— always yours'}
                  </span>
                  {activeLetter.openedAt && <Badge tone="green">Opened {formatLongDate(activeLetter.openedAt)}</Badge>}
                </div>

                <div className="modal-footer">
                  <Button variant="danger" size="sm" onClick={() => setDeleteTarget(activeLetter)}>
                    <Trash2 size={15} /> Delete
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => openEdit(activeLetter)}>
                    <Edit3 size={15} /> Edit Letter
                  </Button>
                  <Button variant="lemon" size="sm" onClick={handleCloseLetter}>
                    Tuck Back In
                  </Button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Write / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Letter' : 'Write an Open When Letter'}
        subtitle="Seal a note inside a colorful envelope for whenever your bestie needs it."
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
              placeholder="e.g. Always on your team"
              maxLength={140}
              required
            />
          </Field>
          <Field label="Message" htmlFor="let-body">
            <Textarea
              id="let-body"
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              placeholder="Write your heartfelt note here..."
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
            <Field label="Envelope color" htmlFor="let-tone">
              <Select id="let-tone" value={form.envelopeTone} onChange={(e) => setForm((f) => ({ ...f, envelopeTone: e.target.value }))}>
                {Object.entries(TONES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Suggested open date (optional)" htmlFor="let-unlock">
            <Input id="let-unlock" type="date" value={form.unlockDate} onChange={(e) => setForm((f) => ({ ...f, unlockDate: e.target.value }))} />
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
