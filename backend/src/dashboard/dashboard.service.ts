import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CalendarEvent } from '../calendar/calendar-event.entity';
import { Countdown } from '../countdowns/countdown.entity';
import { Coupon } from '../coupons/coupon.entity';
import { MemoryPhoto } from '../memories/memory-photo.entity';
import { Memory } from '../memories/memory.entity';
import { ProfileService } from '../profile/profile.service';
import { WishlistItem } from '../wishlist/wishlist-item.entity';

const INSPIRATIONS = [
  {
    kind: 'Quote',
    text: 'Distance only proves how effortlessly our friendship crosses every mile.',
  },
  {
    kind: 'Hangout Idea',
    text: 'Pick a new pastry or drink in your own city, jump on video call, and rate it together out of 10.',
  },
  {
    kind: 'Quote',
    text: 'Some people feel like home, even from a different city and time zone.',
  },
  {
    kind: 'Hangout Idea',
    text: 'Start a shared weekend photo challenge: 3 cute snapshots from today, uploaded straight to Our Memories.',
  },
  {
    kind: 'Quote',
    text: 'Here is to late-night voice notes, shared playlists, and the next airport hug.',
  },
  {
    kind: 'Hangout Idea',
    text: 'Ask Bestie AI Planner for a dream 2-day cafe & photo-booth itinerary for your next reunion.',
  },
  {
    kind: 'Quote',
    text: 'Every countdown ends with the best feeling in the world: finally seeing you again.',
  },
];

@Injectable()
export class DashboardService {
  constructor(
    private profileSvc: ProfileService,
    @InjectRepository(Memory) private memories: Repository<Memory>,
    @InjectRepository(MemoryPhoto) private memoryPhotos: Repository<MemoryPhoto>,
    @InjectRepository(WishlistItem) private wishlist: Repository<WishlistItem>,
    @InjectRepository(Countdown) private countdowns: Repository<Countdown>,
    @InjectRepository(CalendarEvent) private calendarEvents: Repository<CalendarEvent>,
    @InjectRepository(Coupon) private coupons: Repository<Coupon>,
  ) {}

  async getSummary(userId: string) {
    const [profile, allMemories, totalPhotos, allWishlist, allCountdowns, allEvents, availableCoupons] =
      await Promise.all([
        this.profileSvc.getOrCreate(userId),
        this.memories.find({
          where: { userId },
          relations: ['photos'],
          order: { memoryDate: 'DESC', createdAt: 'DESC' },
        }),
        this.memoryPhotos.count({ where: { userId } }),
        this.wishlist.find({ where: { userId }, order: { completed: 'ASC', createdAt: 'DESC' } }),
        this.countdowns.find({ where: { userId }, order: { isPrimary: 'DESC', targetDate: 'ASC' } }),
        this.calendarEvents.find({ where: { userId }, order: { eventDate: 'ASC', eventTime: 'ASC' } }),
        this.coupons.count({ where: { userId, redeemed: false } }),
      ]);

    const places = new Set<string>();
    for (const m of allMemories) {
      if (m.location?.trim()) places.add(m.location.trim().toLowerCase());
    }

    const wishlistCompleted = allWishlist.filter((w) => w.completed).length;

    const startRaw = profile.friendshipStartDate || new Date(profile.joinedAt).toISOString().slice(0, 10);
    const startMs = new Date(`${startRaw}T00:00:00`).getTime();
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayMs = new Date(`${todayStr}T00:00:00`).getTime();
    const daysOfFriendship = Number.isNaN(startMs) ? 1 : Math.max(1, Math.floor((todayMs - startMs) / 86_400_000) + 1);

    const nextReunion =
      allCountdowns.find((c) => c.isPrimary) ??
      allCountdowns.find((c) => c.targetDate >= todayStr) ??
      allCountdowns[0] ??
      null;

    // Merge upcoming Calendar Events and Countdowns (no Adventures)
    const upcomingEvents = [
      ...allEvents
        .filter((e) => e.eventDate >= todayStr)
        .map((e) => ({
          id: `ev-${e.id}`,
          title: e.title,
          date: e.eventDate,
          time: e.eventTime || '',
          category: e.category || 'reminder',
          subtitle: e.notes || '',
          source: 'calendar',
        })),
      ...allCountdowns
        .filter((c) => c.targetDate >= todayStr)
        .map((c) => ({
          id: `cd-${c.id}`,
          title: c.title,
          date: c.targetDate,
          time: '',
          category: c.category || 'reunion',
          subtitle: c.destination || 'Countdown milestone',
          source: 'countdown',
        })),
    ]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);

    const recentMemories = allMemories.slice(0, 6).map((m) => {
      const ordered = [...(m.photos ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
      const cover = m.imageUrl || ordered[0]?.url || '';
      return {
        ...m,
        imageUrl: cover,
        photos: ordered,
        photoCount: ordered.length > 0 ? ordered.length : cover ? 1 : 0,
      };
    });

    const dayIndex = Math.floor(todayMs / 86_400_000) % INSPIRATIONS.length;

    return {
      profile,
      stats: {
        memoriesCount: allMemories.length,
        totalPhotos: Math.max(totalPhotos, allMemories.filter((m) => m.imageUrl).length),
        wishlistTotal: allWishlist.length,
        wishlistCompleted,
        placesVisited: places.size,
        daysOfFriendship,
        couponsAvailable: availableCoupons,
        upcomingEventsCount: upcomingEvents.length,
      },
      nextReunion,
      upcomingEvents,
      recentMemories,
      upcomingWishlist: allWishlist.filter((w) => !w.completed).slice(0, 4),
      dailyInspiration: INSPIRATIONS[Math.abs(dayIndex)],
      inspirations: INSPIRATIONS,
    };
  }
}
