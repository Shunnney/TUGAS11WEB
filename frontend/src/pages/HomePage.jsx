import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  Camera,
  CheckCircle2,
  Circle,
  Compass,
  Heart,
  Images,
  MapPin,
  Plane,
  RefreshCw,
  Sun,
  Ticket,
} from 'lucide-react';
import { resolveMediaUrl } from '../api';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CountUp,
  EmptyState,
  ParallaxFloat,
  ScrollReveal,
  Skeleton,
  TAPE_COLORS,
  WashiTape,
} from '../components/ui';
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
      kind: 'Daily Note',
      text: 'Distance only proves how effortlessly our friendship crosses every mile.',
    };

  const citiesLabel =
    prof?.myCity && prof?.bestieCity
      ? `${prof.myCity} ↔ ${prof.bestieCity}`
      : prof?.myCity || prof?.bestieCity || 'Long-distance besties';

  return (
    <div>
      {/* Sunny Sky Blue Hero Banner with Color-Block Accents */}
      <motion.section
        className="home-hero"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <ParallaxFloat offset={24} className="home-hero-deco" />
        <ParallaxFloat offset={-18} className="home-hero-deco-2" />

        <div style={{ position: 'relative', zIndex: 2, flex: '1 1 440px' }}>
          <div className="page-eyebrow">
            <Sun size={15} /> {formatTodayBanner()}
          </div>
          <h1>Welcome to Our Little Universe!</h1>
          <p className="hand" style={{ margin: '4px 0 4px', fontSize: '1.6rem', color: 'var(--ink)' }}>
            Hey {prof?.name || 'bestie'} &amp; {prof?.bestieName || 'bestie'} — let&rsquo;s make today memorable!
          </p>
          <p style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--ink)' }}>
            {prof?.motto || 'Making memories, planning trips, and finding cute new places together.'}
          </p>
          <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
            <Button onClick={() => onNavigate('memories')}>
              <Camera size={18} /> Open 3D Scrapbook
            </Button>
            <Button variant="lemon" onClick={() => onNavigate('ai')}>
              <Compass size={18} /> Plan Next Hangout
            </Button>
          </div>
        </div>

        <button type="button" className="home-profile-pill" onClick={() => onNavigate('settings')}>
          <div className="avatar-pair">
            <Avatar src={prof?.myAvatarUrl} name={prof?.name || 'You'} size={48} />
            <Avatar src={prof?.bestieAvatarUrl} name={prof?.bestieName || 'Bestie'} size={48} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.04rem', color: 'var(--ink)' }}>
              {prof?.name || 'You'} &amp; {prof?.bestieName || 'Bestie'}
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>{citiesLabel}</div>
          </div>
        </button>
      </motion.section>

      {/* 4 Vibrant Color-Block Friendship Stat Tiles with Animated CountUp */}
      <section className="stats-grid" aria-label="Friendship statistics">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} padded>
                <Skeleton height={44} width={44} style={{ marginBottom: 12 }} />
                <Skeleton height={38} width="48%" style={{ marginBottom: 8 }} />
                <Skeleton height={16} width="72%" />
              </Card>
            ))
          : [
              {
                title: 'Total Memories',
                value: stats?.memoriesCount ?? 0,
                sub: `${stats?.totalPhotos ?? 0} snapshots taped`,
                bg: 'var(--green)',
                icon: Camera,
                page: 'memories',
              },
              {
                title: 'Wishlist Dreams',
                value: stats?.wishlistTotal ?? 0,
                sub: `${stats?.wishlistCompleted ?? 0} checked off`,
                bg: 'var(--pink)',
                icon: Heart,
                page: 'wishlist',
              },
              {
                title: 'Places Visited',
                value: stats?.placesVisited ?? 0,
                sub: 'Locations collected',
                bg: 'var(--lemon)',
                icon: MapPin,
                page: 'memories',
              },
              {
                title: 'Days of Friendship',
                value: stats?.daysOfFriendship ?? 1,
                sub: stats?.couponsAvailable ? `${stats.couponsAvailable} coupons ready` : 'Every single day counts',
                bg: 'var(--mango)',
                icon: Ticket,
                page: 'settings',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.title} delay={idx * 0.05}>
                  <div
                    className="stat-tile"
                    style={{ background: item.bg }}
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
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span className="stat-tile-icon" aria-hidden="true">
                        <Icon size={21} strokeWidth={2.3} />
                      </span>
                      <Badge tone="paper">{item.title}</Badge>
                    </div>
                    <div className="stat-tile-num">
                      <CountUp value={item.value} />
                    </div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--ink)' }}>{item.sub}</div>
                  </div>
                </ScrollReveal>
              );
            })}
      </section>

      {/* Top Bento Row: Next Meetup Countdown + Upcoming Dates */}
      <ScrollReveal>
        <section className="bento-top">
          <div className="reunion-pop-card" aria-label="Next meetup countdown">
            {loading ? (
              <>
                <div style={{ display: 'grid', gap: 12 }}>
                  <Skeleton height={22} width={160} />
                  <Skeleton height={34} width="75%" />
                  <Skeleton height={56} width={210} />
                </div>
                <Skeleton height={200} />
              </>
            ) : reunion ? (
              <>
                <div>
                  <Badge tone="lemon" className="reunion-tag">
                    <Plane size={15} /> Next Meetup Countdown
                  </Badge>
                  <h2 style={{ fontSize: 'clamp(1.6rem, 2.3vw, 2.1rem)', margin: '12px 0 8px' }}>{reunion.title}</h2>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
                    <span className="stamp-tag">
                      <Calendar size={15} /> {formatLongDate(reunion.targetDate)}
                    </span>
                    {reunion.destination && (
                      <span className="stamp-tag">
                        <MapPin size={15} /> {reunion.destination}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div className="countdown-flip-box">
                      <span className="countdown-flip-num">
                        {reunionDays === null ? '—' : <CountUp value={Math.abs(reunionDays)} />}
                      </span>
                      <span style={{ fontWeight: 800, fontSize: '0.98rem' }}>
                        {reunionDays === 0
                          ? 'Today!'
                          : reunionDays < 0
                            ? 'days ago'
                            : reunionDays === 1
                              ? 'day to go'
                              : 'days to go'}
                      </span>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => onNavigate('countdown')}>
                      All Countdowns
                    </Button>
                  </div>
                </div>

                <div
                  style={{
                    height: 215,
                    borderRadius: 16,
                    overflow: 'hidden',
                    border: '2px solid var(--ink)',
                    boxShadow: '4px 4px 0px var(--ink)',
                    background: 'var(--paper)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {reunion.imageUrl ? (
                    <img
                      src={resolveMediaUrl(reunion.imageUrl)}
                      alt={reunion.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{ textAlign: 'center', padding: 20 }}>
                      <Plane size={34} strokeWidth={2.2} style={{ margin: '0 auto 8px', color: 'var(--orange-red-deep)' }} />
                      <div className="hand" style={{ fontSize: '1.6rem' }}>
                        {reunion.destination || 'Counting down to our hug!'}
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div>
                  <Badge tone="lemon">
                    <Plane size={15} /> Next Meetup Countdown
                  </Badge>
                  <h2 style={{ fontSize: '1.8rem', margin: '12px 0 8px' }}>When do we meet next?</h2>
                  <p style={{ margin: '0 0 18px', fontWeight: 600 }}>
                    Pin your next trip, airport hug, or birthday weekend here!
                  </p>
                  <Button onClick={() => onNavigate('countdown')}>Add a Countdown</Button>
                </div>
                <div
                  style={{
                    height: 200,
                    borderRadius: 16,
                    border: '2px solid var(--ink)',
                    background: 'var(--lemon)',
                    display: 'grid',
                    placeItems: 'center',
                    padding: 20,
                    textAlign: 'center',
                  }}
                >
                  <span className="hand" style={{ fontSize: '1.65rem' }}>
                    Next reunion date goes here!
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Upcoming Dates from Calendar & Countdown */}
          <Card padded style={{ background: 'var(--paper)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="section-head" style={{ marginBottom: 2 }}>
              <h2 style={{ fontSize: '1.45rem' }}>Upcoming Dates</h2>
              <Button variant="sky" size="sm" onClick={() => onNavigate('calendar')}>
                Calendar <ArrowRight size={15} />
              </Button>
            </div>

            {loading ? (
              <div style={{ display: 'grid', gap: 10 }}>
                <Skeleton height={58} />
                <Skeleton height={58} />
                <Skeleton height={58} />
              </div>
            ) : data?.upcomingEvents?.length ? (
              <div style={{ display: 'grid', gap: 10 }}>
                {data.upcomingEvents.slice(0, 4).map((ev, i) => {
                  const dt = new Date(`${ev.date}T12:00:00`);
                  const mon = dt.toLocaleDateString('en-US', { month: 'short' });
                  const day = dt.getDate();
                  const chipColors = ['var(--sky)', 'var(--pink)', 'var(--green)', 'var(--lemon)'];
                  return (
                    <div
                      key={ev.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '10px 12px',
                        borderRadius: 12,
                        background: 'var(--white)',
                        border: '1.5px solid var(--ink)',
                        boxShadow: '2px 2px 0px var(--ink)',
                      }}
                    >
                      <div
                        style={{
                          minWidth: 52,
                          padding: '6px 8px',
                          borderRadius: 10,
                          border: '1.5px solid var(--ink)',
                          background: chipColors[i % chipColors.length],
                          textAlign: 'center',
                          fontWeight: 800,
                          lineHeight: 1.1,
                        }}
                      >
                        <div style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>{mon}</div>
                        <div style={{ fontSize: '1.2rem' }}>{day}</div>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>{ev.title}</div>
                        <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', fontWeight: 600 }}>
                          {ev.time ? `${ev.time} · ` : ''}
                          {ev.subtitle || ev.category}
                        </div>
                      </div>
                      <Badge tone={ev.source === 'countdown' ? 'mango' : 'sky'}>{ev.category}</Badge>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '24px 12px' }}>
                <CalendarDays size={30} style={{ margin: '0 auto 8px' }} />
                <p style={{ margin: '0 0 12px', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                  No upcoming dates scheduled yet.
                </p>
                <Button variant="lemon" size="sm" onClick={() => onNavigate('calendar')}>
                  Add First Date
                </Button>
              </div>
            )}
          </Card>
        </section>
      </ScrollReveal>

      {/* Main Content Bento Row: Tilted Recent Memory Polaroids + Pinned Lemon Sticky Note & Wishlist */}
      <ScrollReveal delay={0.05}>
        <section className="bento-main">
          <div>
            <div className="section-head">
              <h2>Recent Memories</h2>
              <Button variant="secondary" size="sm" onClick={() => onNavigate('memories')}>
                Open All Scrapbooks <ArrowRight size={15} />
              </Button>
            </div>

            {loading ? (
              <div className="polaroid-grid">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Card key={i} padded>
                    <Skeleton height={160} style={{ marginBottom: 12 }} />
                    <Skeleton height={22} width="70%" />
                  </Card>
                ))}
              </div>
            ) : data?.recentMemories?.length ? (
              <div className="polaroid-grid">
                {data.recentMemories.slice(0, 6).map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`polaroid-frame ${idx % 2 === 0 ? 'tilt-left' : 'tilt-right'}`}
                    onClick={() => onNavigate('memories', { albumId: m.id })}
                  >
                    <WashiTape color={TAPE_COLORS[idx % TAPE_COLORS.length]} rotate={idx % 2 === 0 ? -4 : 3} />
                    <div className="polaroid-img-wrap">
                      {m.imageUrl ? (
                        <img src={resolveMediaUrl(m.imageUrl)} alt={m.title} />
                      ) : (
                        <div style={{ height: '100%', display: 'grid', placeItems: 'center' }}>
                          <Camera size={28} />
                        </div>
                      )}
                      <span style={{ position: 'absolute', right: 8, bottom: 8 }}>
                        <Badge tone="lemon">
                          <Images size={13} /> {m.photoCount || 1}
                        </Badge>
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1.15rem', marginBottom: 4 }}>{m.title}</h3>
                    <div className="hand" style={{ fontSize: '1.25rem', color: 'var(--ink-secondary)' }}>
                      {formatShortDate(m.memoryDate || m.createdAt)}
                      {m.location ? ` · ${m.location}` : ''}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Camera}
                title="Tape your first memories!"
                description="Create a hardcover memory book and upload snapshots from your favorite dates."
                action={<Button onClick={() => onNavigate('memories')}>Create First Scrapbook</Button>}
              />
            )}
          </div>

          {/* Right Column: Pinned Lemon Yellow Sticky Note + Wishlist Sticker Preview */}
          <div style={{ display: 'grid', gap: 24 }}>
            <div className="sticky-note">
              <WashiTape color="var(--pink)" rotate={3} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Badge tone="paper">{activeInsp.kind || 'Daily Note'}</Badge>
                {inspirations.length > 1 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setInspIdx((i) => (i + 1) % inspirations.length)}
                  >
                    <RefreshCw size={14} /> Shuffle
                  </Button>
                )}
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={inspIdx}
                  className="hand"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  style={{ margin: '0 0 14px', fontSize: '1.65rem', lineHeight: 1.25, color: 'var(--ink)' }}
                >
                  &ldquo;{activeInsp.text}&rdquo;
                </motion.p>
              </AnimatePresence>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '2px dashed var(--ink)' }}>
                <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>Daily Bestie Note</span>
                <button
                  type="button"
                  onClick={() => onNavigate('coupons')}
                  style={{ background: 'none', border: 0, fontWeight: 800, color: 'var(--orange-red-deep)', cursor: 'pointer', textDecoration: 'underline' }}
                >
                  {stats?.couponsAvailable ?? 0} coupons ready
                </button>
              </div>
            </div>

            <Card padded style={{ background: 'var(--pink-soft)' }}>
              <div className="section-head" style={{ marginBottom: 14 }}>
                <h2 style={{ fontSize: '1.4rem' }}>Wishlist Stickers</h2>
                <Button variant="pink" size="sm" onClick={() => onNavigate('wishlist')}>
                  All <ArrowRight size={15} />
                </Button>
              </div>

              {loading ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  <Skeleton height={54} />
                  <Skeleton height={54} />
                </div>
              ) : data?.upcomingWishlist?.length ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  {data.upcomingWishlist.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '10px 12px',
                        borderRadius: 12,
                        background: 'var(--white)',
                        border: '1.5px solid var(--ink)',
                        boxShadow: '2px 2px 0px var(--ink)',
                      }}
                    >
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 10,
                          overflow: 'hidden',
                          border: '1.5px solid var(--ink)',
                          background: 'var(--lemon-soft)',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {item.imageUrl ? (
                          <img src={resolveMediaUrl(item.imageUrl)} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <Heart size={20} />
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>{item.title}</div>
                        <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', fontWeight: 600, textTransform: 'capitalize' }}>
                          {item.category}
                          {item.estimatedBudget ? ` · ${item.estimatedBudget}` : ''}
                        </div>
                      </div>
                      <Badge tone={item.completed ? 'green' : 'lemon'}>
                        {item.completed ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                        {item.completed ? 'Done' : 'Soon'}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '14px 8px' }}>
                  <p style={{ margin: '0 0 12px', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                    Add cafes, movies, and travel dreams!
                  </p>
                  <Button variant="lemon" size="sm" onClick={() => onNavigate('wishlist')}>
                    Add a Dream
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}
