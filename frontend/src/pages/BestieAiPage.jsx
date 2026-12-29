import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coffee,
  Compass,
  ExternalLink,
  Info,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Utensils,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card, Input, Skeleton } from '../components/ui';

const SHORTCUTS = [
  {
    id: 'travel',
    label: 'Travel Planner',
    sub: 'Weekend trips & itineraries',
    icon: Compass,
    bg: 'linear-gradient(135deg, #9C426B, #E88EAD)',
  },
  {
    id: 'food',
    label: 'Food & Cafes',
    sub: 'Aesthetic spots & dining',
    icon: Coffee,
    bg: 'linear-gradient(135deg, #E88EAD, #FFB58E)',
  },
  {
    id: 'hangout',
    label: 'Hangout Ideas',
    sub: 'Cute dates & rainy days',
    icon: Utensils,
    bg: 'linear-gradient(135deg, #8F79C6, #B7A4E8)',
  },
  {
    id: 'budget',
    label: 'Budget Planner',
    sub: 'Smart cost breakdowns',
    icon: Wallet,
    bg: 'linear-gradient(135deg, #439775, #A8D9C2)',
  },
];

const SUGGESTED_PROMPTS = [
  {
    mode: 'food',
    label: 'Find us a cute cafe',
    text: 'Recommend aesthetic cafes in Jakarta with cozy vibes for a bestie catch-up and photo session.',
    location: 'Jakarta',
  },
  {
    mode: 'travel',
    label: 'Plan a weekend getaway',
    text: 'Plan a fun 2-day weekend trip in Bandung with cute cafes, photo spots, and relaxed pacing.',
    location: 'Bandung',
  },
  {
    mode: 'food',
    label: 'Find affordable food nearby',
    text: 'Where can we get delicious, affordable Korean food or cozy dinner for a bestie date?',
    location: 'Jakarta',
  },
  {
    mode: 'hangout',
    label: 'Give us a fun date idea',
    text: 'Suggest cute indoor activities for two best friends when it is raining outside.',
    location: '',
  },
  {
    mode: 'budget',
    label: 'Plan a trip under our budget',
    text: 'Plan a 2-day bestie getaway under Rp 1,000,000 per person including food, transport, and activities.',
    location: 'Bandung',
    budget: 'Rp 1,000,000',
  },
];

export default function BestieAiPage({ call, notify }) {
  const [status, setStatus] = useState(null);
  const [mode, setMode] = useState('travel');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [timeframe, setTimeframe] = useState('');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    call('/ai/status')
      .then(setStatus)
      .catch(() => {});
  }, [call]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  async function sendPrompt(customText, overrides = {}) {
    const text = (customText ?? input).trim();
    if (text.length < 3 || loading) return;

    const chosenMode = overrides.mode ?? mode;
    const chosenLocation = overrides.location !== undefined ? overrides.location : location;
    const chosenBudget = overrides.budget !== undefined ? overrides.budget : budget;

    if (overrides.mode) setMode(overrides.mode);
    if (overrides.location !== undefined) setLocation(overrides.location);
    if (overrides.budget !== undefined) setBudget(overrides.budget);

    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: text };
    const history = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.role === 'user' ? m.content : m.plan?.reply || m.content || '',
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput('');
    setLoading(true);

    try {
      const res = await call('/ai/plan', {
        method: 'POST',
        body: {
          message: text,
          mode: chosenMode,
          ...(chosenLocation.trim() && { location: chosenLocation.trim() }),
          ...(chosenBudget.trim() && { budget: chosenBudget.trim() }),
          ...(timeframe.trim() && { timeframe: timeframe.trim() }),
          ...(history.length > 0 && { history }),
        },
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          plan: res.plan,
          meta: res.meta,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          error: err.message || 'Could not reach Bestie AI Planner right now.',
        },
      ]);
      notify(err.message || 'Planner request failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {/* Vibrant Planner Hero */}
      <section className="planner-hero">
        <div>
          <div className="page-eyebrow">
            <Sparkles size={15} /> Bestie Travel, Food &amp; Hangout Planner
          </div>
          <h1 className="page-title">Hey besties! Where are we going next? ✨</h1>
          <p className="page-subtitle" style={{ marginTop: 6 }}>
            Plan weekend trips, discover aesthetic cafes, brainstorm rainy-day hangouts, or build a realistic budget
            breakdown together.
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
          {status && (
            <Badge tone={status.configured ? 'mint' : 'butter'}>
              <ShieldCheck size={14} />
              {status.configured
                ? `Gemini ready · ${status.model}`
                : 'Add GEMINI_API_KEY in backend/.env'}
            </Badge>
          )}
          {status && (
            <Badge tone={status.placesConfigured ? 'mint' : 'lavender'}>
              <MapPin size={14} />
              {status.placesConfigured
                ? 'Live Google Places connected'
                : 'General AI ideas mode (Places key optional)'}
            </Badge>
          )}
        </div>
      </section>

      {/* 4 Colorful Planning Mode Shortcuts */}
      <section className="planner-shortcuts" aria-label="Planning shortcuts">
        {SHORTCUTS.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.id}
              type="button"
              className={`shortcut-card${mode === s.id ? ' active' : ''}`}
              onClick={() => setMode(s.id)}
            >
              <span className="shortcut-icon" style={{ background: s.bg }} aria-hidden="true">
                <Icon size={21} />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.02rem', color: 'var(--text)' }}>{s.label}</div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{s.sub}</div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Main 2-Column Planner Workspace */}
      <div className="planner-grid">
        {/* Left: Chat Stream + Input Composer */}
        <div style={{ display: 'grid', gap: 18 }}>
          {/* Context Filter Bar (Optional Location, Budget, Timeframe) */}
          <Card padded style={{ padding: '16px 18px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City / Area (e.g. Bandung)"
                aria-label="Preferred city or area"
              />
              <Input
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="Budget (e.g. Rp 300k or $50)"
                aria-label="Budget"
              />
              <Input
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                placeholder="Duration (e.g. 2 days / Sunday)"
                aria-label="Timeframe"
              />
            </div>
          </Card>

          {/* Conversation History */}
          <div className="chat-stream">
            {messages.length === 0 && !loading && (
              <Card padded style={{ textAlign: 'center', padding: '40px 24px' }}>
                <Sparkles size={30} style={{ color: 'var(--berry)', margin: '0 auto 10px' }} />
                <h2 style={{ fontSize: '1.45rem', marginBottom: 8 }}>Ready whenever you two are!</h2>
                <p style={{ margin: '0 auto', maxWidth: '50ch', color: 'var(--text-secondary)', fontSize: '1rem' }}>
                  Pick a quick prompt on the right or ask anything below — from aesthetic brunch cafes and Korean BBQ
                  spots to full weekend itineraries under your budget.
                </p>
              </Card>
            )}

            {messages.map((m) => {
              if (m.role === 'user') {
                return (
                  <div key={m.id} className="chat-bubble-user">
                    {m.content}
                  </div>
                );
              }
              if (m.error) {
                return (
                  <div key={m.id} className="chat-bubble-ai">
                    <p className="auth-error">{m.error}</p>
                  </div>
                );
              }

              const { plan, meta } = m;
              return (
                <article key={m.id} className="chat-bubble-ai">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <Badge tone="berry">{plan.summary}</Badge>
                    </div>
                    <Badge tone={plan.placesMeta?.verifiedCount > 0 ? 'mint' : 'lavender'}>
                      {plan.placesMeta?.verifiedCount > 0 ? <CheckCircle2 size={13} /> : <Info size={13} />}
                      {plan.placesMeta?.verifiedCount > 0
                        ? `${plan.placesMeta.verifiedCount} Google Places verified`
                        : `AI Suggestion · ${meta?.model || 'gemini'}`}
                    </Badge>
                  </div>

                  <p style={{ margin: 0, fontSize: '1.03rem', lineHeight: 1.65 }}>{plan.reply}</p>

                  {/* Places verification clarity banner */}
                  {plan.placesMeta?.note && (
                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-sm)',
                        background: plan.placesMeta.verifiedCount > 0 ? 'var(--mint-tint)' : 'var(--lavender-tint)',
                        color: plan.placesMeta.verifiedCount > 0 ? 'var(--mint-deep)' : '#523b8f',
                        fontSize: '0.88rem',
                        fontWeight: 500,
                      }}
                    >
                      {plan.placesMeta.note}
                    </div>
                  )}

                  {/* Recommendation Cards */}
                  {plan.recommendations?.length > 0 && (
                    <div>
                      <h3 style={{ fontSize: '1.22rem', marginBottom: 12 }}>Top Recommendations</h3>
                      <div className="rec-grid">
                        {plan.recommendations.map((rec, i) => (
                          <div key={`${rec.name}-${i}`} className={`rec-card${rec.verified ? ' verified' : ''}`}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.14rem' }}>{rec.name}</strong>
                              <Badge tone={rec.verified ? 'mint' : 'rose'}>
                                {rec.verified ? 'Verified Place' : 'AI Idea'}
                              </Badge>
                            </div>

                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {rec.type && <Badge tone="lavender">{rec.type}</Badge>}
                              {rec.priceRange && <Badge tone="butter">{rec.priceRange}</Badge>}
                              {typeof rec.rating === 'number' && (
                                <Badge tone="mint">
                                  <Star size={12} /> {rec.rating}
                                  {rec.ratingCount ? ` (${rec.ratingCount})` : ''}
                                </Badge>
                              )}
                            </div>

                            {(rec.address || rec.location) && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                <MapPin size={15} style={{ flexShrink: 0, color: 'var(--berry)' }} />
                                <span>{rec.address || rec.location}</span>
                              </div>
                            )}

                            <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text)' }}>{rec.whyVisit}</p>

                            {rec.bestTime && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                                <Clock size={14} /> Best time: {rec.bestTime}
                              </div>
                            )}

                            {rec.tips && (
                              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: 8 }}>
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
                                  gap: 5,
                                  color: 'var(--berry)',
                                  fontWeight: 700,
                                  fontSize: '0.9rem',
                                  textDecoration: 'none',
                                  marginTop: 2,
                                }}
                              >
                                Open in Google Maps <ExternalLink size={14} />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Suggested Itinerary */}
                  {plan.itinerary?.length > 0 && (
                    <div>
                      <h3 style={{ fontSize: '1.22rem', marginBottom: 10 }}>Suggested Itinerary</h3>
                      <div style={{ display: 'grid', gap: 10 }}>
                        {plan.itinerary.map((step, i) => (
                          <div
                            key={i}
                            style={{
                              padding: '13px 16px',
                              borderRadius: 'var(--radius-md)',
                              background: 'var(--warm-white)',
                              border: '1.5px solid var(--border)',
                              borderLeft: '4px solid var(--purple)',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                              <strong style={{ color: 'var(--berry)', fontSize: '0.92rem' }}>{step.dayOrSlot}</strong>
                              {step.estimatedCost && <Badge tone="butter">{step.estimatedCost}</Badge>}
                            </div>
                            <div style={{ fontWeight: 700, fontSize: '1.04rem', margin: '3px 0' }}>{step.title}</div>
                            <div style={{ fontSize: '0.94rem', color: 'var(--text-secondary)' }}>{step.details}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Budget Breakdown */}
                  {plan.budgetBreakdown?.length > 0 && (
                    <div>
                      <h3 style={{ fontSize: '1.22rem', marginBottom: 10 }}>Estimated Spending Breakdown</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                        {plan.budgetBreakdown.map((b, i) => (
                          <div
                            key={i}
                            style={{
                              padding: '12px 14px',
                              borderRadius: 'var(--radius-md)',
                              background: 'var(--butter-tint)',
                              border: '1.5px solid rgba(246, 217, 120, 0.7)',
                            }}
                          >
                            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{b.category}</div>
                            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.22rem', fontWeight: 700, color: 'var(--berry)', margin: '3px 0' }}>
                              {b.estimate}
                            </div>
                            {b.notes && <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{b.notes}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Practical Tips */}
                  {plan.tips?.length > 0 && (
                    <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--peach-tint)' }}>
                      <strong style={{ display: 'block', marginBottom: 6, color: '#9c4317' }}>Bestie Planning Tips</strong>
                      <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4, fontSize: '0.94rem' }}>
                        {plan.tips.map((tip, i) => (
                          <li key={i}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })}

            {loading && (
              <div className="chat-bubble-ai">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--berry)', fontWeight: 700 }}>
                  <Sparkles size={18} /> Planning cute spots and ideas for you two...
                </div>
                <Skeleton height={22} width="65%" />
                <div className="rec-grid">
                  <Skeleton height={130} />
                  <Skeleton height={130} />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Chat Composer */}
          <Card padded style={{ padding: '16px 18px' }}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt();
              }}
              style={{ display: 'flex', gap: 10, alignItems: 'center' }}
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask e.g. 'Plan a 2-day Bandung cafe & thrift trip under Rp 800k'..."
                maxLength={1000}
                disabled={loading}
              />
              <Button type="submit" disabled={loading || input.trim().length < 3}>
                <Send size={17} /> Ask Planner
              </Button>
            </form>
          </Card>
        </div>

        {/* Right Sidebar: Prompt Suggestion Cards + Controls */}
        <aside style={{ display: 'grid', gap: 16 }}>
          <Card padded>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.3rem' }}>Try Asking</h2>
              {messages.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setMessages([])}>
                  <Trash2 size={14} /> Clear
                </Button>
              )}
            </div>
            <div className="prompt-chip-list">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="prompt-chip"
                  disabled={loading}
                  onClick={() =>
                    sendPrompt(p.text, {
                      mode: p.mode,
                      ...(p.location !== undefined ? { location: p.location } : {}),
                      ...(p.budget !== undefined ? { budget: p.budget } : {}),
                    })
                  }
                >
                  <div style={{ color: 'var(--berry)', marginBottom: 3 }}>{p.label}</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', fontWeight: 400 }}>{p.text}</div>
                </button>
              ))}
            </div>
          </Card>

          <Card padded style={{ background: 'var(--lavender-tint)', borderColor: 'rgba(183, 164, 232, 0.6)' }}>
            <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>Verified Real Places</h3>
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              Bestie AI never invents fake addresses or star ratings. Add <code>GOOGLE_PLACES_API_KEY</code> to{' '}
              <code>backend/.env</code> to enrich cafe and restaurant cards with live verified addresses, ratings, and
              Google Maps links.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
