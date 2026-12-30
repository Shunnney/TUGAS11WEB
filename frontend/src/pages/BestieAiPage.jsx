import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookmarkPlus,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Compass,
  ExternalLink,
  Info,
  MapPin,
  Plane,
  RefreshCw,
  ShieldCheck,
  Star,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card, Field, Input, Select, SPRING_SNAPPY } from '../components/ui';
import { todayIso } from '../utils/dates';

const STARTER_STICKERS = [
  {
    label: 'Weekend cafe crawl',
    color: 'var(--sky)',
    mode: 'food',
    location: 'Jakarta',
    budget: 'Rp 250,000',
    prompt: 'Plan a cozy weekend cafe crawl in Jakarta with 3 aesthetic spots and dessert stops for two besties.',
  },
  {
    label: 'Budget hangout ideas',
    color: 'var(--lemon)',
    mode: 'budget',
    location: 'Bandung',
    budget: 'Rp 200,000',
    prompt: 'Give us fun, budget-friendly bestie hangout ideas under Rp 200,000 total including snacks and activities.',
  },
  {
    label: 'Rainy day plan',
    color: 'var(--green)',
    mode: 'hangout',
    location: '',
    budget: '',
    prompt: 'Suggest cute indoor hangout ideas and cozy food stops when it is raining outside.',
  },
  {
    label: 'Foodie adventure',
    color: 'var(--mango)',
    mode: 'food',
    location: 'Jakarta',
    budget: 'Rp 300,000',
    prompt: 'Where can we go for delicious Korean food, street snacks, and a sweet dessert stop for a bestie date?',
  },
  {
    label: 'Surprise trip itinerary',
    color: 'var(--pink)',
    mode: 'travel',
    location: 'Bandung',
    budget: 'Rp 1,000,000',
    prompt: 'Build a joyful 2-day weekend getaway itinerary in Bandung with cute cafes, photo spots, and realistic costs.',
  },
];

const LOADING_PHRASES = [
  'Mapping the fun...',
  'Picking cute stops...',
  'Sketching your itinerary...',
  'Checking budget ideas...',
];

const MODES = [
  { value: 'travel', label: 'Travel Trip' },
  { value: 'food', label: 'Food & Cafes' },
  { value: 'hangout', label: 'Hangout Ideas' },
  { value: 'budget', label: 'Budget Plan' },
];

export default function BestieAiPage({ call, notify, celebrate, onNavigate }) {
  const [status, setStatus] = useState(null);
  const [mode, setMode] = useState('travel');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [timeframe, setTimeframe] = useState('');
  const [input, setInput] = useState('');

  const [history, setHistory] = useState([]);
  const [latestResult, setLatestResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  // Human-in-the-loop Review & Confirm Deck (user explicitly chooses what to save)
  const [reviewItems, setReviewItems] = useState([]);
  const [saveTarget, setSaveTarget] = useState('wishlist'); // 'wishlist' | 'calendar'
  const [saveDate, setSaveDate] = useState(todayIso());
  const [savingDeck, setSavingDeck] = useState(false);

  useEffect(() => {
    call('/ai/status')
      .then(setStatus)
      .catch(() => {});
  }, [call]);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setPhraseIdx((i) => (i + 1) % LOADING_PHRASES.length), 1500);
    return () => clearInterval(t);
  }, [loading]);

  function applySticker(sticker) {
    setMode(sticker.mode);
    if (sticker.location) setLocation(sticker.location);
    if (sticker.budget) setBudget(sticker.budget);
    setInput(sticker.prompt);
  }

  async function runPlan(e) {
    e?.preventDefault();
    const message = input.trim();
    if (message.length < 3 || loading) return;

    setErrorMsg('');
    setLoading(true);
    setPhraseIdx(0);

    try {
      const res = await call('/ai/plan', {
        method: 'POST',
        body: {
          message,
          mode,
          ...(location.trim() && { location: location.trim() }),
          ...(budget.trim() && { budget: budget.trim() }),
          ...(timeframe.trim() && { timeframe: timeframe.trim() }),
          ...(history.length > 0 && { history: history.slice(-6) }),
        },
      });

      const entry = {
        id: `plan-${Date.now()}`,
        query: message,
        plan: res.plan,
        meta: res.meta,
      };
      setLatestResult(entry);
      setHistory((prev) => [
        ...prev,
        { role: 'user', content: message },
        { role: 'assistant', content: res.plan.reply },
      ]);

      // Populate explicit Review & Confirm Deck — NEVER auto-saved to DB
      const draftCards = [
        ...(res.plan.recommendations || []).map((r, i) => ({
          id: `rec-${i}`,
          checked: true,
          title: r.name,
          details: r.whyVisit,
          budget: r.priceRange || '',
          category: mode === 'food' ? 'food' : mode === 'travel' ? 'places' : 'activities',
          verified: r.verified,
        })),
        ...(res.plan.itinerary || []).slice(0, 3).map((step, i) => ({
          id: `itin-${i}`,
          checked: false,
          title: `${step.dayOrSlot}: ${step.title}`,
          details: step.details,
          budget: step.estimatedCost || '',
          category: 'activities',
          verified: false,
        })),
      ];
      setReviewItems(draftCards);
      setInput('');
    } catch (err) {
      setErrorMsg(err.message || 'Could not generate a plan right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveConfirmedPlan() {
    const selected = reviewItems.filter((item) => item.checked && item.title.trim());
    if (selected.length === 0) {
      notify('Select at least one item in the review deck first', 'error');
      return;
    }

    setSavingDeck(true);
    try {
      if (saveTarget === 'wishlist') {
        for (const item of selected) {
          await call('/wishlist', {
            method: 'POST',
            body: {
              title: item.title.trim().slice(0, 120),
              description: item.details.trim().slice(0, 600),
              category: item.category || 'activities',
              estimatedBudget: item.budget.trim().slice(0, 60),
              priority: 'medium',
            },
          });
        }
        celebrate?.();
        notify(`Saved ${selected.length} item${selected.length === 1 ? '' : 's'} to your Wishlist!`);
      } else {
        for (const item of selected) {
          await call('/calendar', {
            method: 'POST',
            body: {
              title: item.title.trim().slice(0, 120),
              eventDate: saveDate || todayIso(),
              category: 'reunion',
              notes: `${item.details}${item.budget ? ` (${item.budget})` : ''}`.trim().slice(0, 600),
            },
          });
        }
        celebrate?.();
        notify(`Added ${selected.length} stop${selected.length === 1 ? '' : 's'} to your Calendar!`);
      }
      setReviewItems((prev) => prev.map((it) => (it.checked ? { ...it, checked: false, saved: true } : it)));
    } catch {
      // handled
    } finally {
      setSavingDeck(false);
    }
  }

  const plan = latestResult?.plan;

  return (
    <div>
      {/* Sunny Editorial Planning Studio Header */}
      <motion.section
        className="planner-header-card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
      >
        <div>
          <div className="page-eyebrow" style={{ background: 'var(--lemon)' }}>
            <Compass size={15} /> Sunny Trip &amp; Hangout Studio
          </div>
          <h1 className="page-title">Bestie AI Planner</h1>
          <p className="page-subtitle" style={{ color: 'var(--ink)' }}>
            Pick a starter sticker or tell me your city and budget—we&rsquo;ll sketch a tidy itinerary, food stops, and
            hangout ideas for you to review before saving.
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
          {status && (
            <Badge tone={status.configured ? 'lemon' : 'pink'}>
              <ShieldCheck size={14} />
              {status.configured ? `Model: ${status.model}` : 'Configure GEMINI_API_KEY in backend/.env'}
            </Badge>
          )}
          {status && (
            <Badge tone={status.placesConfigured ? 'paper' : 'sky'}>
              <MapPin size={14} />
              {status.placesConfigured ? 'Google Places Verified Search On' : 'General AI Ideas Mode'}
            </Badge>
          )}
        </div>
      </motion.section>

      {/* One-Click Tactile Prompt Stickers */}
      <div className="starter-stickers" aria-label="Quick planning prompt stickers">
        {STARTER_STICKERS.map((s, idx) => (
          <motion.button
            key={s.label}
            type="button"
            className="starter-sticker"
            style={{ background: s.color }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04, duration: 0.24 }}
            whileHover={{ y: -3, rotate: idx % 2 === 0 ? -1.5 : 1.5 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => applySticker(s)}
          >
            <Coffee size={16} strokeWidth={2.3} />
            {s.label}
          </motion.button>
        ))}
      </div>

      {/* Main 2-Column Studio Grid */}
      <div className="planner-studio-grid">
        {/* Left: Tidy Composer + Structured Itinerary & Postcards */}
        <div style={{ display: 'grid', gap: 22 }}>
          <Card padded>
            <form className="form-grid" onSubmit={runPlan}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
                <Field label="Focus" htmlFor="plan-mode">
                  <Select id="plan-mode" value={mode} onChange={(e) => setMode(e.target.value)}>
                    {MODES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="City / Area" htmlFor="plan-city">
                  <Input
                    id="plan-city"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Bandung"
                  />
                </Field>
                <Field label="Budget" htmlFor="plan-budget">
                  <Input
                    id="plan-budget"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="e.g. Rp 300k"
                  />
                </Field>
                <Field label="Timeframe" htmlFor="plan-time">
                  <Input
                    id="plan-time"
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value)}
                    placeholder="e.g. 2 days"
                  />
                </Field>
              </div>

              <Field label="What are we planning?" htmlFor="plan-input">
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <Input
                    id="plan-input"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="e.g. Cute cafes, thrift shops, and dessert spots in Bandung under Rp 500k"
                    maxLength={1000}
                    style={{ flex: '1 1 280px' }}
                    disabled={loading}
                  />
                  <Button type="submit" disabled={loading || input.trim().length < 3}>
                    <Plane size={17} /> {loading ? 'Planning...' : 'Plan It'}
                  </Button>
                </div>
              </Field>
            </form>
          </Card>

          {/* Friendly Playful Error / Retry Card */}
          {errorMsg && (
            <Card padded style={{ background: 'var(--pink)', display: 'flex', justifyContent: 'space-between', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: 4 }}>Oops — the planner hit a bump</h3>
                <p style={{ margin: 0, fontWeight: 600 }}>{errorMsg}</p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setErrorMsg('')}>
                <RefreshCw size={15} /> Dismiss
              </Button>
            </Card>
          )}

          {/* Playful Calm Loading State (Bouncing Paper Plane + Hopping Palette Dots) */}
          {loading && (
            <Card padded style={{ background: 'var(--lemon-soft)', textAlign: 'center', padding: '42px 24px' }}>
              <motion.div
                animate={{ y: [0, -10, 0], rotate: [-4, 6, -4] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  width: 56,
                  height: 56,
                  margin: '0 auto 14px',
                  borderRadius: 16,
                  background: 'var(--sky)',
                  border: '2px solid var(--ink)',
                  boxShadow: '3px 3px 0px var(--ink)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Plane size={26} />
              </motion.div>

              <div className="hopping-dots" style={{ marginBottom: 12 }}>
                {['var(--sky)', 'var(--green)', 'var(--lemon)', 'var(--mango)', 'var(--pink)'].map((c, i) => (
                  <motion.span
                    key={c}
                    className="hopping-dot"
                    style={{ background: c }}
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 0.7, delay: i * 0.1, repeat: Infinity }}
                  />
                ))}
              </div>
              <h3 style={{ fontSize: '1.35rem' }}>{LOADING_PHRASES[phraseIdx]}</h3>
            </Card>
          )}

          {/* Structured, Scannable Result Cards */}
          {plan && !loading && (
            <motion.div
              key={latestResult.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_SNAPPY}
              style={{ display: 'grid', gap: 20 }}
            >
              {/* Intro Summary Card */}
              <Card padded style={{ background: 'var(--paper)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                  <Badge tone="lemon">{plan.summary}</Badge>
                  <Badge tone={plan.placesMeta?.verifiedCount > 0 ? 'green' : 'sky'}>
                    {plan.placesMeta?.verifiedCount > 0 ? <CheckCircle2 size={14} /> : <Info size={14} />}
                    {plan.placesMeta?.verifiedCount > 0
                      ? `${plan.placesMeta.verifiedCount} Verified Places`
                      : 'AI Suggestions (General Ideas)'}
                  </Badge>
                </div>
                <p style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 500 }}>{plan.reply}</p>
                {plan.placesMeta?.note && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1.5px solid var(--ink)',
                      background: plan.placesMeta.verifiedCount > 0 ? 'var(--green-soft)' : 'var(--sky-soft)',
                      fontSize: '0.9rem',
                      fontWeight: 600,
                    }}
                  >
                    {plan.placesMeta.note}
                  </div>
                )}
              </Card>

              {/* Postcard Recommendation Tiles */}
              {plan.recommendations?.length > 0 && (
                <div>
                  <h2 style={{ fontSize: 'var(--text-section)', marginBottom: 14 }}>Recommended Stops</h2>
                  <div className="postcard-grid">
                    {plan.recommendations.map((rec, i) => (
                      <motion.article
                        key={`${rec.name}-${i}`}
                        className="postcard-tile"
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <h3 style={{ fontSize: '1.22rem' }}>{rec.name}</h3>
                          <Badge tone={rec.verified ? 'green' : 'sky'}>
                            {rec.verified ? <CheckCircle2 size={13} /> : <Info size={13} />}
                            {rec.verified ? 'Verified Place' : 'AI Suggestion'}
                          </Badge>
                        </div>

                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {rec.type && <Badge tone="pink">{rec.type}</Badge>}
                          {rec.priceRange && (
                            <Badge tone="lemon">
                              <Wallet size={13} /> {rec.priceRange}
                            </Badge>
                          )}
                          {typeof rec.rating === 'number' && (
                            <Badge tone="green">
                              <Star size={13} /> {rec.rating}
                              {rec.ratingCount ? ` (${rec.ratingCount})` : ''}
                            </Badge>
                          )}
                        </div>

                        {(rec.address || rec.location) && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.94rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                            <MapPin size={15} /> {rec.address || rec.location}
                          </div>
                        )}

                        <p style={{ margin: 0, fontSize: '0.98rem' }}>{rec.whyVisit}</p>

                        {rec.bestTime && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                            <Clock size={14} /> Best time: {rec.bestTime}
                          </div>
                        )}

                        {rec.tips && (
                          <div style={{ paddingTop: 10, borderTop: '1.5px dashed var(--ink)', fontSize: '0.92rem', color: 'var(--ink-secondary)' }}>
                            <strong>Tip:</strong> {rec.tips}
                          </div>
                        )}

                        {rec.mapsUrl && (
                          <a
                            href={rec.mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              color: 'var(--sky-deep)',
                              fontWeight: 800,
                              fontSize: '0.94rem',
                              textDecoration: 'underline',
                            }}
                          >
                            Open in Google Maps <ExternalLink size={14} />
                          </a>
                        )}
                      </motion.article>
                    ))}
                  </div>
                </div>
              )}

              {/* Perforated Itinerary Strips */}
              {plan.itinerary?.length > 0 && (
                <div>
                  <h2 style={{ fontSize: 'var(--text-section)', marginBottom: 14 }}>Itinerary Strip</h2>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {plan.itinerary.map((step, i) => {
                      const stripeColors = ['var(--sky)', 'var(--green)', 'var(--mango)', 'var(--pink)', 'var(--chartreuse)'];
                      return (
                        <motion.div
                          key={i}
                          className="itinerary-ticket"
                          style={{ borderLeftColor: stripeColors[i % stripeColors.length] }}
                          initial={{ opacity: 0, x: -14 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.06, duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                            <Badge tone="paper">{step.dayOrSlot}</Badge>
                            {step.estimatedCost && <Badge tone="lemon">{step.estimatedCost}</Badge>}
                          </div>
                          <h3 style={{ fontSize: '1.16rem', margin: '4px 0' }}>{step.title}</h3>
                          <p style={{ margin: 0, fontSize: '0.96rem', color: 'var(--ink-secondary)' }}>{step.details}</p>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Budget Breakdown + Tips */}
              {(plan.budgetBreakdown?.length > 0 || plan.tips?.length > 0) && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                  {plan.budgetBreakdown?.length > 0 && (
                    <Card padded style={{ background: 'var(--lemon-soft)' }}>
                      <h3 style={{ fontSize: '1.25rem', marginBottom: 12 }}>Estimated Cost Breakdown</h3>
                      <div style={{ display: 'grid', gap: 10 }}>
                        {plan.budgetBreakdown.map((b, i) => (
                          <div
                            key={i}
                            style={{
                              padding: '10px 12px',
                              borderRadius: 10,
                              background: 'var(--white)',
                              border: '1.5px solid var(--ink)',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: 800 }}>
                              <span>{b.category}</span>
                              <span style={{ color: 'var(--orange-red-deep)' }}>{b.estimate}</span>
                            </div>
                            {b.notes && <div style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginTop: 2 }}>{b.notes}</div>}
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}

                  {plan.tips?.length > 0 && (
                    <Card padded style={{ background: 'var(--mango-soft)' }}>
                      <h3 style={{ fontSize: '1.25rem', marginBottom: 12 }}>Practical Bestie Tips</h3>
                      <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8, fontSize: '0.96rem', fontWeight: 500 }}>
                        {plan.tips.map((tip, i) => (
                          <li key={i}>{tip}</li>
                        ))}
                      </ul>
                    </Card>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* Right Column: Interactive Review & Confirm Deck (Human-in-the-Loop Save) */}
        <aside style={{ display: 'grid', gap: 18 }}>
          <Card padded style={{ background: 'var(--paper)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h2 style={{ fontSize: '1.35rem' }}>Review &amp; Confirm Deck</h2>
              {reviewItems.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setReviewItems([])}>
                  <Trash2 size={14} /> Clear
                </Button>
              )}
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.94rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
              AI never saves automatically. Check the stops you love, tweak titles or budgets, then confirm where to save them.
            </p>

            {reviewItems.length === 0 ? (
              <div
                style={{
                  padding: '26px 16px',
                  borderRadius: 12,
                  border: '2px dashed var(--ink)',
                  background: 'var(--canvas)',
                  textAlign: 'center',
                }}
              >
                <p className="hand" style={{ margin: 0, fontSize: '1.35rem' }}>
                  Generate a plan on the left to review &amp; save picks here!
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {reviewItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      border: '2px solid var(--ink)',
                      background: item.checked ? 'var(--lemon-soft)' : 'var(--white)',
                      display: 'grid',
                      gap: 8,
                    }}
                  >
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 700 }}>
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) =>
                          setReviewItems((prev) =>
                            prev.map((x) => (x.id === item.id ? { ...x, checked: e.target.checked } : x)),
                          )
                        }
                        style={{ width: 18, height: 18 }}
                      />
                      <span style={{ flex: 1 }}>{item.saved ? 'Saved!' : 'Include in save'}</span>
                      {item.saved && (
                        <Badge tone="green">
                          <Check size={12} /> Saved
                        </Badge>
                      )}
                    </label>
                    <Input
                      value={item.title}
                      onChange={(e) =>
                        setReviewItems((prev) =>
                          prev.map((x) => (x.id === item.id ? { ...x, title: e.target.value } : x)),
                        )
                      }
                      aria-label="Edit item title"
                      style={{ height: 38, fontSize: '0.92rem' }}
                    />
                    <Input
                      value={item.budget}
                      onChange={(e) =>
                        setReviewItems((prev) =>
                          prev.map((x) => (x.id === item.id ? { ...x, budget: e.target.value } : x)),
                        )
                      }
                      placeholder="Estimated cost (optional)"
                      aria-label="Edit estimated cost"
                      style={{ height: 36, fontSize: '0.88rem' }}
                    />
                  </div>
                ))}

                <div style={{ paddingTop: 10, borderTop: '2px solid var(--ink)', display: 'grid', gap: 10 }}>
                  <Field label="Save selected items to:" htmlFor="save-dest">
                    <Select id="save-dest" value={saveTarget} onChange={(e) => setSaveTarget(e.target.value)}>
                      <option value="wishlist">Our Wishlist (Dream List)</option>
                      <option value="calendar">Our Calendar</option>
                    </Select>
                  </Field>

                  {saveTarget === 'calendar' && (
                    <Field label="Calendar date" htmlFor="save-date">
                      <Input id="save-date" type="date" value={saveDate} onChange={(e) => setSaveDate(e.target.value)} />
                    </Field>
                  )}

                  <Button onClick={handleSaveConfirmedPlan} disabled={savingDeck} style={{ width: '100%' }}>
                    {saveTarget === 'wishlist' ? <BookmarkPlus size={18} /> : <CalendarPlus size={18} />}
                    {savingDeck ? 'Saving...' : 'Save to Our Plan'}
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate(saveTarget === 'wishlist' ? 'wishlist' : 'calendar')}
                    style={{ width: '100%' }}
                  >
                    Open {saveTarget === 'wishlist' ? 'Wishlist' : 'Calendar'}
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card padded style={{ background: 'var(--sky-soft)' }}>
            <h3 style={{ fontSize: '1.15rem', marginBottom: 6 }}>Honest Place Badges</h3>
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
              <strong>Verified Place</strong> (Green) comes directly from Google Places when <code>GOOGLE_PLACES_API_KEY</code> is set in{' '}
              <code>backend/.env</code>. <strong>AI Suggestion</strong> (Sky Blue) marks general itinerary ideas with no fabricated addresses or ratings.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
