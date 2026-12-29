import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  Camera,
  CheckCircle2,
  Circle,
  Heart,
  Images,
  MapPin,
  Plane,
  RefreshCw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { resolveMediaUrl } from '../api';
import { Avatar, Badge, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { daysUntil, formatLongDate, formatShortDate, formatTodayBanner } from '../utils/dates';

export default function HomePage({ call, onNavigate, profile, onProfileLoaded }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inspIdx, setInspIdx] = useState(0);

  useEffect(() => {
    let active = true;
    call('/dashboard')
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res.profile) onProfileLoaded?.(res.profile);
        const idx = res.inspirations?.findIndex((i) => i.text === res.dailyInspiration?.text);
        setInspIdx(idx >= 0 ? idx : 0);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [call]);

  const prof = data?.profile ?? profile;
  const stats = data?.stats;
  const reunion = data?.nextReunion;
  const reunionDays = reunion ? daysUntil(reunion.targetDate) : null;
  const inspirations = data?.inspirations ?? [];
  const activeInsp =
    inspirations[inspIdx] ??
    data?.dailyInspiration ?? {
      kind: 'Quote',
      text: 'Distance only proves how effortlessly our friendship crosses every mile.',
    };

  const citiesLabel =
    prof?.myCity && prof?.bestieCity
      ? `${prof.myCity} ↔ ${prof.bestieCity}`
      : prof?.myCity || prof?.bestieCity || 'Besties across the miles';

  return (
    <div>
      {/* Colorful Welcome Banner */}
      <section className="home-banner">
        <div style={{ flex: '1 1 420px' }}>
          <div className="home-welcome-date">
            <Sun size={15} /> {formatTodayBanner()}
          </div>
          <h1>Welcome to Our Little Universe! 💗</h1>
          <p>{prof?.motto || 'Making memories, planning adventures, and finding new places together.'}</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <Button onClick={() => onNavigate('memories')}>
              <Camera size={17} /> Add Memory Photos
            </Button>
            <Button variant="lavender" onClick={() => onNavigate('ai')}>
              <Sparkles size={17} /> Plan with Bestie AI
            </Button>
          </div>
        </div>

        <button type="button" className="home-profile-pill" onClick={() => onNavigate('settings')}>
          <div className="avatar-pair">
            <Avatar src={prof?.myAvatarUrl} name={prof?.name || 'You'} size={46} />
            <Avatar src={prof?.bestieAvatarUrl} name={prof?.bestieName || 'Bestie'} size={46} />
          </div>
          <div>
            <div className="home-profile-names">
              Hi {prof?.name || 'Bestie'} &amp; {prof?.bestieName || 'Bestie'}
            </div>
            <div className="home-profile-cities">{citiesLabel}</div>
          </div>
        </button>
      </section>

      {/* 4 Colorful Friendship Statistics Cards */}
      <section className="stats-grid" aria-label="Friendship statistics">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} padded>
                <Skeleton height={42} width={42} style={{ marginBottom: 12 }} />
                <Skeleton height={34} width="50%" style={{ marginBottom: 8 }} />
                <Skeleton height={16} width="72%" />
              </Card>
            ))
          : [
              {
                label: `${stats?.totalPhotos ?? 0} photos in ${stats?.memoriesCount ?? 0} albums`,
                title: 'Total Memories',
                value: stats?.memoriesCount ?? 0,
                icon: Camera,
                tone: 'tone-rose',
                page: 'memories',
              },
              {
                label: `${stats?.wishlistCompleted ?? 0} completed so far`,
                title: 'Wishlist Items',
                value: stats?.wishlistTotal ?? 0,
                icon: Heart,
                tone: 'tone-lavender',
                page: 'wishlist',
              },
              {
                label: 'Unique spots captured',
                title: 'Places Visited',
                value: stats?.placesVisited ?? 0,
                icon: MapPin,
                tone: 'tone-mint',
                page: 'memories',
              },
              {
                label: stats?.couponsAvailable
                  ? `${stats.couponsAvailable} coupons waiting`
                  : 'Counting every single day',
                title: 'Days of Friendship',
                value: stats?.daysOfFriendship ?? 1,
                icon: Sparkles,
                tone: 'tone-butter',
                page: 'settings',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`stat-card ${item.tone}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => onNavigate(item.page)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNavigate(item.page);
                    }
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span className="stat-icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={2} />
                    </span>
                    <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                      {item.title}
                    </span>
                  </div>
                  <div className="stat-value">{item.value}</div>
                  <div className="stat-label">{item.label}</div>
                </div>
              );
            })}
      </section>

      {/* Top Bento Row: Prominent Next Meetup Countdown + Upcoming Calendar Events */}
      <section className="bento-row-top">
        <div className="reunion-hero" aria-label="Next meetup countdown">
          {loading ? (
            <>
              <div style={{ display: 'grid', gap: 12 }}>
                <Skeleton height={18} width={160} />
                <Skeleton height={34} width="75%" />
                <Skeleton height={54} width={200} />
              </div>
              <Skeleton height={200} />
            </>
          ) : reunion ? (
            <>
              <div>
                <div className="reunion-eyebrow">
                  <Plane size={15} /> Next Meetup Countdown
                </div>
                <h2>{reunion.title}</h2>
                <div className="reunion-meta">
                  <span>
                    <Calendar size={16} /> {formatLongDate(reunion.targetDate)}
                  </span>
                  {reunion.destination && (
                    <span>
                      <MapPin size={16} /> {reunion.destination}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div className="reunion-days-pill">
                    <span className="reunion-days-num">
                      {reunionDays === null ? '—' : Math.abs(reunionDays)}
                    </span>
                    <span className="reunion-days-unit">
                      {reunionDays === 0
                        ? 'Today!'
                        : reunionDays < 0
                          ? 'days ago'
                          : reunionDays === 1
                            ? 'day to go'
                            : 'days to go'}
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate('countdown')}
                    style={{ background: '#ffffff', color: 'var(--berry)', borderColor: 'transparent' }}
                  >
                    All Countdowns
                  </Button>
                </div>
              </div>

              <div className="reunion-visual">
                {reunion.imageUrl ? (
                  <img src={resolveMediaUrl(reunion.imageUrl)} alt={reunion.title} />
                ) : (
                  <div style={{ textAlign: 'center', padding: 20, color: '#ffffff' }}>
                    <Plane size={34} strokeWidth={1.7} style={{ margin: '0 auto 8px' }} />
                    <div className="hand-accent" style={{ fontSize: '1.55rem' }}>
                      {reunion.destination || 'Counting down to our hug!'}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="reunion-eyebrow">
                  <Plane size={15} /> Next Meetup Countdown
                </div>
                <h2>When is our next reunion?</h2>
                <p style={{ margin: '0 0 18px', color: 'rgba(255,255,255,0.9)', fontSize: '1rem' }}>
                  Pin your next hangout, birthday weekend, or flight so we can count down every day together.
                </p>
                <Button
                  variant="secondary"
                  onClick={() => onNavigate('countdown')}
                  style={{ background: '#ffffff', color: 'var(--berry)', borderColor: 'transparent' }}
                >
                  Create a Countdown
                </Button>
              </div>
              <div className="reunion-visual">
                <div style={{ textAlign: 'center', padding: 20, color: '#ffffff' }}>
                  <Plane size={34} strokeWidth={1.7} style={{ margin: '0 auto 8px' }} />
                  <div className="hand-accent" style={{ fontSize: '1.45rem' }}>
                    Next date loading...
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right Card: Upcoming Events from Calendar & Countdown */}
        <div className="upcoming-events-card">
          <div className="section-head" style={{ marginBottom: 4 }}>
            <h2 style={{ fontSize: '1.4rem' }}>Upcoming Dates</h2>
            <button type="button" className="section-link" onClick={() => onNavigate('calendar')}>
              Calendar <ArrowRight size={16} />
            </button>
          </div>

          {loading ? (
            <div style={{ display: 'grid', gap: 10 }}>
              <Skeleton height={58} />
              <Skeleton height={58} />
              <Skeleton height={58} />
            </div>
          ) : data?.upcomingEvents?.length ? (
            <div style={{ display: 'grid', gap: 10 }}>
              {data.upcomingEvents.slice(0, 4).map((ev) => {
                const dt = new Date(`${ev.date}T12:00:00`);
                const mon = dt.toLocaleDateString('en-US', { month: 'short' });
                const day = dt.getDate();
                return (
                  <div key={ev.id} className="event-mini-row">
                    <div className="event-date-chip">
                      <div style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>{mon}</div>
                      <div style={{ fontSize: '1.2rem' }}>{day}</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text)' }}>{ev.title}</div>
                      <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        {ev.time ? `${ev.time} · ` : ''}
                        {ev.subtitle || ev.category}
                      </div>
                    </div>
                    <Badge tone={ev.source === 'countdown' ? 'rose' : 'lavender'}>{ev.category}</Badge>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '26px 12px', color: 'var(--text-secondary)' }}>
              <CalendarDays size={28} style={{ color: 'var(--purple)', margin: '0 auto 8px' }} />
              <p style={{ margin: '0 0 12px', fontSize: '0.96rem' }}>No upcoming dates scheduled yet.</p>
              <Button variant="lavender" size="sm" onClick={() => onNavigate('calendar')}>
                Add a Date
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Main Content Asymmetric Bento Row: Recent Memories (Left 8fr) + Wishlist & Inspiration (Right 4fr) */}
      <section className="bento-row-main">
        <div>
          <div className="section-head">
            <h2>Recent Memories</h2>
            <button type="button" className="section-link" onClick={() => onNavigate('memories')}>
              View Complete Gallery <ArrowRight size={16} />
            </button>
          </div>

          {loading ? (
            <div className="home-memories-grid">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} padded>
                  <Skeleton height={180} style={{ marginBottom: 12 }} />
                  <Skeleton height={20} width="70%" />
                </Card>
              ))}
            </div>
          ) : data?.recentMemories?.length ? (
            <div className="home-memories-grid">
              {data.recentMemories.slice(0, 5).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="album-card"
                  onClick={() => onNavigate('memories')}
                >
                  <div className="album-cover">
                    {m.imageUrl ? (
                      <img src={resolveMediaUrl(m.imageUrl)} alt={m.title} />
                    ) : (
                      <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: 'var(--berry)' }}>
                        <Camera size={28} />
                      </div>
                    )}
                    <span className="album-photo-count">
                      <Images size={14} /> {m.photoCount || 1}
                    </span>
                  </div>
                  <div className="album-title">{m.title}</div>
                  {m.caption && <p className="album-caption">{m.caption}</p>}
                  <div className="album-meta">
                    <span>{formatShortDate(m.memoryDate || m.createdAt)}</span>
                    {m.location && (
                      <span>
                        <MapPin size={14} /> {m.location}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Camera}
              title="Start your photo gallery!"
              description="Upload multiple snapshots into cute memory albums — trips, cafe dates, and random hangouts."
              action={<Button onClick={() => onNavigate('memories')}>Upload First Album</Button>}
            />
          )}
        </div>

        {/* Right Column: Daily Bestie Inspiration + Wishlist Preview */}
        <div style={{ display: 'grid', gap: 22 }}>
          <div className="inspiration-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Badge tone="berry">{activeInsp.kind || 'Daily Inspiration'}</Badge>
              {inspirations.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setInspIdx((i) => (i + 1) % inspirations.length)}
                  style={{ color: 'var(--berry)' }}
                >
                  <RefreshCw size={15} /> Shuffle
                </Button>
              )}
            </div>
            <blockquote className="inspiration-quote">&ldquo;{activeInsp.text}&rdquo;</blockquote>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid rgba(156,66,107,0.18)' }}>
              <span className="hand-accent" style={{ fontSize: '1.35rem', color: 'var(--berry)' }}>
                besties forever
              </span>
              <button type="button" className="section-link" onClick={() => onNavigate('coupons')}>
                {stats?.couponsAvailable ?? 0} coupons ready
              </button>
            </div>
          </div>

          <Card padded>
            <div className="section-head" style={{ marginBottom: 14 }}>
              <h2 style={{ fontSize: '1.4rem' }}>Our Dream List</h2>
              <button type="button" className="section-link" onClick={() => onNavigate('wishlist')}>
                See all <ArrowRight size={15} />
              </button>
            </div>

            {loading ? (
              <div style={{ display: 'grid', gap: 10 }}>
                <Skeleton height={54} />
                <Skeleton height={54} />
              </div>
            ) : data?.upcomingWishlist?.length ? (
              <div className="wishlist-mini-list">
                {data.upcomingWishlist.map((item) => (
                  <div key={item.id} className="wishlist-mini-row">
                    <div className="wishlist-mini-thumb">
                      {item.imageUrl ? (
                        <img src={resolveMediaUrl(item.imageUrl)} alt={item.title} />
                      ) : (
                        <Heart size={20} />
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{item.title}</div>
                      <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                        {item.category}
                        {item.estimatedBudget ? ` · ${item.estimatedBudget}` : ''}
                      </div>
                    </div>
                    <Badge tone={item.completed ? 'mint' : 'rose'}>
                      {item.completed ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                      {item.completed ? 'Done' : 'Next'}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '18px 8px', color: 'var(--text-secondary)' }}>
                <p style={{ margin: '0 0 12px', fontSize: '0.95rem' }}>
                  Save cafes, trips, and fun ideas to try together!
                </p>
                <Button variant="soft" size="sm" onClick={() => onNavigate('wishlist')}>
                  Add a Dream
                </Button>
              </div>
            )}
          </Card>
        </div>
      </section>
    </div>
  );
}
