import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Hourglass,
  MapPin,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { resolveMediaUrl } from '../api';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  CountUp,
  EmptyState,
  Field,
  ImageUpload,
  Input,
  Modal,
  PageHeader,
  ScrollReveal,
  Select,
  Skeleton,
  SPRING_SNAPPY,
  Textarea,
} from '../components/ui';
import { daysUntil, formatLongDate, todayIso } from '../utils/dates';

const EVENT_COLORS = {
  reunion: { dot: 'var(--orange-red)', badge: 'mango' },
  call: { dot: 'var(--sky)', badge: 'sky' },
  birthday: { dot: 'var(--pink)', badge: 'pink' },
  reminder: { dot: 'var(--green)', badge: 'green' },
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const COUNTDOWN_CATEGORIES = [
  { value: 'reunion', label: 'Next Meetup / Reunion' },
  { value: 'birthday', label: 'Birthday' },
  { value: 'trip', label: 'Upcoming Trip' },
  { value: 'anniversary', label: 'Friendship Anniversary' },
  { value: 'other', label: 'Special Event' },
];

const COUNTDOWN_HEADERS = ['var(--sky)', 'var(--green)', 'var(--mango)', 'var(--pink)', 'var(--lemon)'];

const EMPTY_EVENT = {
  title: '',
  eventDate: todayIso(),
  eventTime: '',
  category: 'call',
  notes: '',
};

const EMPTY_COUNTDOWN = {
  title: '',
  destination: '',
  targetDate: todayIso(),
  description: '',
  imageUrl: '',
  category: 'reunion',
  isPrimary: false,
};

export default function CalendarCountdownPage({ call, token, notify, celebrate, initialTab = 'calendar' }) {
  const [tab, setTab] = useState(initialTab);
  const today = todayIso();

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const [viewMonth, setViewMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(today);

  const [events, setEvents] = useState([]);
  const [countdowns, setCountdowns] = useState([]);
  const [loading, setLoading] = useState(true);

  // Event modal
  const [evFormOpen, setEvFormOpen] = useState(false);
  const [editingEv, setEditingEv] = useState(null);
  const [evForm, setEvForm] = useState(EMPTY_EVENT);
  const [savingEv, setSavingEv] = useState(false);
  const [deleteEvTarget, setDeleteEvTarget] = useState(null);
  const [deletingEv, setDeletingEv] = useState(false);

  // Countdown modal
  const [cdFormOpen, setCdFormOpen] = useState(false);
  const [editingCd, setEditingCd] = useState(null);
  const [cdForm, setCdForm] = useState(EMPTY_COUNTDOWN);
  const [savingCd, setSavingCd] = useState(false);
  const [deleteCdTarget, setDeleteCdTarget] = useState(null);
  const [deletingCd, setDeletingCd] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ev, cd] = await Promise.all([call('/calendar'), call('/countdowns')]);
      setEvents(ev);
      setCountdowns(cd);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    load();
  }, [load]);

  const allCalendarEntries = useMemo(() => {
    const list = events.map((e) => ({ ...e, source: 'calendar', date: e.eventDate }));
    for (const cd of countdowns) {
      if (cd.targetDate) {
        list.push({
          id: `cd-${cd.id}`,
          title: cd.title,
          date: cd.targetDate,
          eventTime: '',
          category: cd.category === 'birthday' ? 'birthday' : 'reunion',
          notes: cd.destination ? `Countdown · ${cd.destination}` : 'Countdown milestone',
          source: 'countdown',
        });
      }
    }
    return list;
  }, [events, countdowns]);

  const byDate = useMemo(() => {
    const map = new Map();
    for (const entry of allCalendarEntries) {
      if (!map.has(entry.date)) map.set(entry.date, []);
      map.get(entry.date).push(entry);
    }
    return map;
  }, [allCalendarEntries]);

  const cells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const result = [];
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthDays - i);
      result.push({ iso: toIso(d), day: d.getDate(), other: true });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      result.push({ iso: toIso(d), day, other: false });
    }
    while (result.length % 7 !== 0) {
      const idx = result.length - (firstDay + daysInMonth) + 1;
      const d = new Date(year, month + 1, idx);
      result.push({ iso: toIso(d), day: d.getDate(), other: true });
    }
    return result;
  }, [viewMonth]);

  const selectedEntries = byDate.get(selectedDate) || [];
  const monthLabel = viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  function openCreateEvent(dateOverride) {
    setEditingEv(null);
    setEvForm({ ...EMPTY_EVENT, eventDate: dateOverride || selectedDate || today });
    setEvFormOpen(true);
  }

  function openEditEvent(ev) {
    setEditingEv(ev);
    setEvForm({
      title: ev.title || '',
      eventDate: ev.eventDate || today,
      eventTime: ev.eventTime || '',
      category: ev.category || 'call',
      notes: ev.notes || '',
    });
    setEvFormOpen(true);
  }

  async function handleSaveEvent(e) {
    e.preventDefault();
    setSavingEv(true);
    try {
      if (editingEv) {
        const updated = await call(`/calendar/${editingEv.id}`, { method: 'PATCH', body: evForm });
        setEvents((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        notify('Event updated!');
      } else {
        const created = await call('/calendar', { method: 'POST', body: evForm });
        setEvents((prev) => [...prev, created]);
        setSelectedDate(created.eventDate);
        celebrate?.();
        notify('Event pinned to Calendar!');
      }
      setEvFormOpen(false);
    } catch {
      // handled
    } finally {
      setSavingEv(false);
    }
  }

  async function handleDeleteEvent() {
    if (!deleteEvTarget) return;
    setDeletingEv(true);
    try {
      await call(`/calendar/${deleteEvTarget.id}`, { method: 'DELETE' });
      setEvents((prev) => prev.filter((x) => x.id !== deleteEvTarget.id));
      setDeleteEvTarget(null);
      notify('Event removed');
    } catch {
      // handled
    } finally {
      setDeletingEv(false);
    }
  }

  function openCreateCountdown() {
    setEditingCd(null);
    setCdForm({ ...EMPTY_COUNTDOWN, isPrimary: countdowns.length === 0 });
    setCdFormOpen(true);
  }

  function openEditCountdown(cd) {
    setEditingCd(cd);
    setCdForm({
      title: cd.title || '',
      destination: cd.destination || '',
      targetDate: cd.targetDate || today,
      description: cd.description || '',
      imageUrl: cd.imageUrl || '',
      category: cd.category || 'reunion',
      isPrimary: Boolean(cd.isPrimary),
    });
    setCdFormOpen(true);
  }

  async function handleSaveCountdown(e) {
    e.preventDefault();
    setSavingCd(true);
    try {
      if (editingCd) {
        await call(`/countdowns/${editingCd.id}`, { method: 'PATCH', body: cdForm });
        notify('Countdown updated!');
      } else {
        await call('/countdowns', { method: 'POST', body: cdForm });
        celebrate?.();
        notify('Countdown started!');
      }
      setCdFormOpen(false);
      await load();
    } catch {
      // handled
    } finally {
      setSavingCd(false);
    }
  }

  async function pinPrimary(cd) {
    try {
      await call(`/countdowns/${cd.id}`, { method: 'PATCH', body: { isPrimary: true } });
      notify(`"${cd.title}" pinned to Home Dashboard!`);
      await load();
    } catch {
      // handled
    }
  }

  async function handleDeleteCountdown() {
    if (!deleteCdTarget) return;
    setDeletingCd(true);
    try {
      await call(`/countdowns/${deleteCdTarget.id}`, { method: 'DELETE' });
      setCountdowns((prev) => prev.filter((c) => c.id !== deleteCdTarget.id));
      setDeleteCdTarget(null);
      notify('Countdown removed');
    } catch {
      // handled
    } finally {
      setDeletingCd(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Shared Dates & Milestones"
        title="Calendar & Countdown"
        subtitle="Switch smoothly between our monthly calendar and live flip countdowns for every big day ahead."
        actions={
          tab === 'calendar' ? (
            <Button onClick={() => openCreateEvent()}>
              <Plus size={18} /> Add Event
            </Button>
          ) : (
            <Button onClick={openCreateCountdown}>
              <Plus size={18} /> New Countdown
            </Button>
          )
        }
      />

      {/* Animated Sliding Tab Switcher */}
      <div className="tab-switcher" role="tablist" aria-label="Calendar and Countdown views">
        {[
          { id: 'calendar', label: `Calendar (${events.length})`, icon: CalendarDays },
          { id: 'countdown', label: `Countdown (${countdowns.length})`, icon: Hourglass },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className="tab-switch-btn"
              onClick={() => setTab(item.id)}
            >
              {active && (
                <motion.span layoutId="cal-cd-tab" className="tab-switch-pill" transition={SPRING_SNAPPY} />
              )}
              <span className="tab-switch-label">
                <Icon size={18} /> {item.label}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'calendar' ? (
          <motion.div
            key="tab-calendar"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="calendar-layout"
          >
            <Card padded>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '1.6rem' }}>{monthLabel}</h2>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button
                    variant="sky"
                    size="sm"
                    onClick={() => {
                      const d = new Date();
                      setViewMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                      setSelectedDate(today);
                    }}
                  >
                    Today
                  </Button>
                  <Button
                    variant="secondary"
                    icon
                    aria-label="Previous month"
                    onClick={() => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                  >
                    <ChevronLeft size={20} />
                  </Button>
                  <Button
                    variant="secondary"
                    icon
                    aria-label="Next month"
                    onClick={() => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                  >
                    <ChevronRight size={20} />
                  </Button>
                </div>
              </div>

              <div className="cal-weekdays">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="cal-weekday">
                    {w}
                  </div>
                ))}
              </div>

              {loading ? (
                <Skeleton height={380} />
              ) : (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${viewMonth.getFullYear()}-${viewMonth.getMonth()}`}
                    className="cal-days"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.2, ease: [0.2, 0.9, 0.3, 1] }}
                  >
                    {cells.map((c) => {
                      const dayEntries = byDate.get(c.iso) || [];
                      const classes = [
                        'cal-day',
                        c.other ? 'other-month' : '',
                        c.iso === today ? 'today' : '',
                        c.iso === selectedDate ? 'selected' : '',
                      ]
                        .filter(Boolean)
                        .join(' ');
                      return (
                        <motion.button
                          key={c.iso}
                          type="button"
                          className={classes}
                          whileTap={{ scale: 0.93 }}
                          onClick={() => setSelectedDate(c.iso)}
                        >
                          <span>{c.day}</span>
                          <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }} aria-hidden="true">
                            {dayEntries.slice(0, 4).map((entry) => (
                              <span
                                key={entry.id}
                                style={{
                                  width: 9,
                                  height: 9,
                                  borderRadius: '50%',
                                  border: '1.5px solid var(--ink)',
                                  background: EVENT_COLORS[entry.category]?.dot || 'var(--mango)',
                                }}
                              />
                            ))}
                          </span>
                        </motion.button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              )}

              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 18, paddingTop: 14, borderTop: '2px solid var(--ink)' }}>
                {Object.entries(EVENT_COLORS).map(([k, meta]) => (
                  <Badge key={k} tone={meta.badge}>
                    {k}
                  </Badge>
                ))}
              </div>
            </Card>

            {/* Selected Day Card */}
            <Card padded style={{ background: 'var(--lemon-soft)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 18 }}>
                <div>
                  <Badge tone="paper">Selected Date</Badge>
                  <h2 style={{ fontSize: '1.45rem', marginTop: 8 }}>{formatLongDate(selectedDate)}</h2>
                </div>
                <Button variant="lemon" size="sm" onClick={() => openCreateEvent(selectedDate)}>
                  <Plus size={16} /> Add
                </Button>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedDate}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  {selectedEntries.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '28px 12px' }}>
                      <CalendarDays size={32} style={{ margin: '0 auto 10px' }} />
                      <p style={{ margin: 0, fontWeight: 700, color: 'var(--ink-secondary)' }}>Nothing scheduled on this day yet.</p>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gap: 12 }}>
                      {selectedEntries.map((entry, idx) => {
                        const meta = EVENT_COLORS[entry.category] || EVENT_COLORS.reminder;
                        return (
                          <motion.div
                            key={entry.id}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.04, duration: 0.2 }}
                            style={{
                              padding: '14px 16px',
                              borderRadius: 12,
                              border: '2px solid var(--ink)',
                              boxShadow: '3px 3px 0px var(--ink)',
                              background: 'var(--white)',
                              borderLeft: `8px solid ${meta.dot}`,
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{entry.title}</div>
                                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
                                  <Badge tone={meta.badge}>{entry.category}</Badge>
                                  {entry.eventTime && (
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.88rem', fontWeight: 700 }}>
                                      <Clock size={14} /> {entry.eventTime}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {entry.source === 'calendar' && (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <Button variant="secondary" icon onClick={() => openEditEvent(entry)} aria-label="Edit event">
                                    <Edit3 size={15} />
                                  </Button>
                                  <Button variant="danger" icon onClick={() => setDeleteEvTarget(entry)} aria-label="Delete event">
                                    <Trash2 size={15} />
                                  </Button>
                                </div>
                              )}
                            </div>
                            {entry.notes && (
                              <p style={{ margin: '8px 0 0', fontSize: '0.94rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                                {entry.notes}
                              </p>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="tab-countdown"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {loading ? (
              <div className="countdown-grid">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Card key={i} padded>
                    <Skeleton height={150} style={{ marginBottom: 14 }} />
                    <Skeleton height={24} width="65%" />
                  </Card>
                ))}
              </div>
            ) : countdowns.length === 0 ? (
              <EmptyState
                icon={Hourglass}
                title="No countdowns running yet"
                description="Create a countdown for your next meetup, birthday, trip, or friendiversary!"
                action={<Button onClick={openCreateCountdown}>Create First Countdown</Button>}
              />
            ) : (
              <div className="countdown-grid">
                {countdowns.map((item, idx) => {
                  const diff = daysUntil(item.targetDate);
                  const label =
                    diff === 0
                      ? 'happening today!'
                      : diff > 0
                        ? diff === 1
                          ? 'day left'
                          : 'days left'
                        : 'days ago';
                  return (
                    <ScrollReveal key={item.id} delay={Math.min(idx * 0.05, 0.2)}>
                      <Card interactive style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
                        <div
                          style={{
                            height: 158,
                            borderBottom: '2px solid var(--ink)',
                            background: COUNTDOWN_HEADERS[idx % COUNTDOWN_HEADERS.length],
                            display: 'grid',
                            placeItems: 'center',
                            overflow: 'hidden',
                          }}
                        >
                          {item.imageUrl ? (
                            <img src={resolveMediaUrl(item.imageUrl)} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <Hourglass size={34} strokeWidth={2.2} />
                          )}
                        </div>

                        <div className="card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <Badge tone="sky">{item.category}</Badge>
                              {item.isPrimary && (
                                <Badge tone="orange-red">
                                  <Star size={12} /> Home Pinned
                                </Badge>
                              )}
                            </div>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <Button variant="secondary" icon onClick={() => openEditCountdown(item)} aria-label="Edit countdown">
                                <Edit3 size={15} />
                              </Button>
                              <Button variant="danger" icon onClick={() => setDeleteCdTarget(item)} aria-label="Delete countdown">
                                <Trash2 size={15} />
                              </Button>
                            </div>
                          </div>

                          <h3 style={{ fontSize: '1.3rem' }}>{item.title}</h3>

                          <div className="countdown-flip-box" style={{ background: 'var(--lemon-soft)', alignSelf: 'flex-start' }}>
                            <span className="countdown-flip-num">
                              {diff === null ? '—' : <CountUp value={Math.abs(diff)} />}
                            </span>
                            <span style={{ fontWeight: 800, fontSize: '0.96rem' }}>{label}</span>
                          </div>

                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            <span className="stamp-tag">
                              <Calendar size={14} /> {formatLongDate(item.targetDate)}
                            </span>
                            {item.destination && (
                              <span className="stamp-tag">
                                <MapPin size={14} /> {item.destination}
                              </span>
                            )}
                          </div>

                          {item.description && (
                            <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                              {item.description}
                            </p>
                          )}

                          {!item.isPrimary && (
                            <div style={{ marginTop: 'auto', paddingTop: 10 }}>
                              <Button variant="lemon" size="sm" onClick={() => pinPrimary(item)}>
                                <Star size={14} /> Pin to Home
                              </Button>
                            </div>
                          )}
                        </div>
                      </Card>
                    </ScrollReveal>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Calendar Event Modal */}
      <Modal
        open={evFormOpen}
        onClose={() => setEvFormOpen(false)}
        title={editingEv ? 'Edit Calendar Event' : 'Add Calendar Event'}
        subtitle="Schedule a hangout, birthday, trip date, or catch-up call."
      >
        <form className="form-grid" onSubmit={handleSaveEvent}>
          <Field label="Event title" htmlFor="cal-title">
            <Input
              id="cal-title"
              value={evForm.title}
              onChange={(e) => setEvForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Sunday evening video call & skincare night"
              maxLength={120}
              required
            />
          </Field>
          <div className="form-row-2">
            <Field label="Date" htmlFor="cal-date">
              <Input id="cal-date" type="date" value={evForm.eventDate} onChange={(e) => setEvForm((f) => ({ ...f, eventDate: e.target.value }))} required />
            </Field>
            <Field label="Time (optional)" htmlFor="cal-time">
              <Input id="cal-time" type="time" value={evForm.eventTime} onChange={(e) => setEvForm((f) => ({ ...f, eventTime: e.target.value }))} />
            </Field>
          </div>
          <Field label="Category" htmlFor="cal-cat">
            <Select id="cal-cat" value={evForm.category} onChange={(e) => setEvForm((f) => ({ ...f, category: e.target.value }))}>
              <option value="call">Video Call / Hangout</option>
              <option value="reunion">Reunion / Meetup</option>
              <option value="birthday">Birthday</option>
              <option value="reminder">Special Occasion / Reminder</option>
            </Select>
          </Field>
          <Field label="Notes (optional)" htmlFor="cal-notes">
            <Textarea id="cal-notes" value={evForm.notes} onChange={(e) => setEvForm((f) => ({ ...f, notes: e.target.value }))} maxLength={600} />
          </Field>
          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <Button variant="secondary" onClick={() => setEvFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingEv}>
              {savingEv ? 'Saving...' : editingEv ? 'Save Changes' : 'Save Event'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Countdown Modal */}
      <Modal
        open={cdFormOpen}
        onClose={() => setCdFormOpen(false)}
        title={editingCd ? 'Edit Countdown' : 'New Countdown'}
        subtitle="Track a meetup, birthday, trip, or friendship anniversary."
      >
        <form className="form-grid" onSubmit={handleSaveCountdown}>
          <ImageUpload
            label="Cover photo (optional)"
            value={cdForm.imageUrl}
            onChange={(url) => setCdForm((f) => ({ ...f, imageUrl: url }))}
            token={token}
            onError={(msg) => notify(msg, 'error')}
          />
          <Field label="Countdown title" htmlFor="cd-title">
            <Input
              id="cd-title"
              value={cdForm.title}
              onChange={(e) => setCdForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Summer Reunion in Bali"
              maxLength={120}
              required
            />
          </Field>
          <div className="form-row-2">
            <Field label="Target date" htmlFor="cd-date">
              <Input id="cd-date" type="date" value={cdForm.targetDate} onChange={(e) => setCdForm((f) => ({ ...f, targetDate: e.target.value }))} required />
            </Field>
            <Field label="Category" htmlFor="cd-cat">
              <Select id="cd-cat" value={cdForm.category} onChange={(e) => setCdForm((f) => ({ ...f, category: e.target.value }))}>
                {COUNTDOWN_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Destination (optional)" htmlFor="cd-dest">
            <Input id="cd-dest" value={cdForm.destination} onChange={(e) => setCdForm((f) => ({ ...f, destination: e.target.value }))} maxLength={120} />
          </Field>
          <Field label="Short note (optional)" htmlFor="cd-desc">
            <Textarea id="cd-desc" value={cdForm.description} onChange={(e) => setCdForm((f) => ({ ...f, description: e.target.value }))} maxLength={500} />
          </Field>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.98rem', cursor: 'pointer', fontWeight: 700 }}>
            <input
              type="checkbox"
              checked={cdForm.isPrimary}
              onChange={(e) => setCdForm((f) => ({ ...f, isPrimary: e.target.checked }))}
              style={{ width: 18, height: 18 }}
            />
            Pin as Next Meetup Countdown on Home
          </label>
          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <Button variant="secondary" onClick={() => setCdFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingCd}>
              {savingCd ? 'Saving...' : editingCd ? 'Save Changes' : 'Create Countdown'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteEvTarget)}
        onClose={() => setDeleteEvTarget(null)}
        onConfirm={handleDeleteEvent}
        busy={deletingEv}
        title="Delete this event?"
        description={`"${deleteEvTarget?.title}" will be removed from your calendar.`}
      />

      <ConfirmDialog
        open={Boolean(deleteCdTarget)}
        onClose={() => setDeleteCdTarget(null)}
        onConfirm={handleDeleteCountdown}
        busy={deletingCd}
        title="Delete this countdown?"
        description={`"${deleteCdTarget?.title}" will be permanently removed.`}
      />
    </div>
  );
}

function toIso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
