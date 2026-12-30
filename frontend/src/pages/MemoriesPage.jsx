import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  BookOpen,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Edit3,
  FilePlus2,
  Flower2,
  Heart,
  ImagePlus,
  Images,
  MapPin,
  Palette,
  PenLine,
  Plane,
  Plus,
  Quote,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Sparkles,
  Stamp,
  Star,
  Sticker,
  StickyNote,
  Sun,
  Tag,
  Trash2,
  Upload,
  Utensils,
  X,
} from 'lucide-react';
import { resolveMediaUrl, uploadImages } from '../api';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EASE_FLUTTER,
  EmptyState,
  Field,
  FilterTabs,
  Input,
  Modal,
  PageHeader,
  ScrollReveal,
  Select,
  Skeleton,
  SPRING_SNAPPY,
  TAPE_COLORS,
  Textarea,
  WashiTape,
} from '../components/ui';
import { formatLongDate, formatShortDate, todayIso } from '../utils/dates';

const CATEGORIES = [
  { value: 'all', label: 'All Books', color: 'var(--lemon)' },
  { value: 'travel', label: 'Trips & Getaways', color: 'var(--sky)' },
  { value: 'food', label: 'Cafe & Food Dates', color: 'var(--mango)' },
  { value: 'daily', label: 'Random Hangouts', color: 'var(--pink)' },
  { value: 'reunions', label: 'Reunions', color: 'var(--green)' },
  { value: 'milestones', label: 'Milestones', color: 'var(--chartreuse)' },
  { value: 'calls', label: 'Video Calls', color: 'var(--sky)' },
];

const BOOK_THEMES = [
  { bg: 'var(--sky)', spine: 'var(--orange-red)', badge: 'lemon' },
  { bg: 'var(--green)', spine: 'var(--sky-deep)', badge: 'pink' },
  { bg: 'var(--mango)', spine: 'var(--orange-red-deep)', badge: 'lemon' },
  { bg: 'var(--pink)', spine: 'var(--pink-deep)', badge: 'sky' },
  { bg: 'var(--lemon)', spine: 'var(--green-deep)', badge: 'pink' },
  { bg: 'var(--chartreuse)', spine: 'var(--orange-red)', badge: 'sky' },
];

const STICKY_COLORS = [
  { key: 'lemon', bg: 'var(--lemon)' },
  { key: 'pink', bg: 'var(--pink)' },
  { key: 'sky', bg: 'var(--sky)' },
  { key: 'green', bg: 'var(--green)' },
  { key: 'mango', bg: 'var(--mango)' },
  { key: 'chartreuse', bg: 'var(--chartreuse)' },
];

const STICKER_PRESETS = [
  { id: 'heart', label: 'Besties', icon: Heart, color: 'pink', type: 'sticker' },
  { id: 'star', label: 'Core Memory', icon: Star, color: 'lemon', type: 'sticker' },
  { id: 'plane', label: 'Trip Mode', icon: Plane, color: 'sky', type: 'sticker' },
  { id: 'camera', label: 'Snap!', icon: Camera, color: 'green', type: 'sticker' },
  { id: 'coffee', label: 'Cafe Date', icon: Coffee, color: 'mango', type: 'sticker' },
  { id: 'food', label: 'Yum!', icon: Utensils, color: 'chartreuse', type: 'sticker' },
  { id: 'sparkle', label: 'Good Vibes', icon: Sparkles, color: 'lemon', type: 'sticker' },
  { id: 'pin', label: 'Here!', icon: MapPin, color: 'pink', type: 'sticker' },
  { id: 'flower', label: 'Cute Day', icon: Flower2, color: 'green', type: 'sticker' },
  { id: 'sun', label: 'Sunny Day', icon: Sun, color: 'mango', type: 'sticker' },
  { id: 'tape-chartreuse', label: 'Chartreuse Tape', icon: Tag, color: 'chartreuse', type: 'tape' },
  { id: 'tape-pink', label: 'Pink Washi Tape', icon: Tag, color: 'pink', type: 'tape' },
  { id: 'tape-sky', label: 'Sky Washi Tape', icon: Tag, color: 'sky', type: 'tape' },
];

const STICKER_ICON_MAP = {
  heart: Heart,
  star: Star,
  plane: Plane,
  camera: Camera,
  coffee: Coffee,
  food: Utensils,
  sparkle: Sparkles,
  pin: MapPin,
  flower: Flower2,
  sun: Sun,
};

const COLOR_VAR = {
  lemon: 'var(--lemon)',
  pink: 'var(--pink)',
  sky: 'var(--sky)',
  green: 'var(--green)',
  mango: 'var(--mango)',
  chartreuse: 'var(--chartreuse)',
  paper: 'var(--paper)',
};

const EMPTY_FORM = {
  title: '',
  caption: '',
  memoryDate: todayIso(),
  location: '',
  category: 'daily',
  mood: '',
  tagsText: '',
  featured: false,
};

export default function MemoriesPage({ call, token, notify, celebrate, initialAlbumId = null }) {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Album Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [stagedFiles, setStagedFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  // 3D Scrapbook Viewer + Interactive Editor State
  const [openAlbum, setOpenAlbum] = useState(null);
  const [openThemeIdx, setOpenThemeIdx] = useState(0);
  const [coverSwungOpen, setCoverSwungOpen] = useState(false);
  const [spreadIdx, setSpreadIdx] = useState(0);
  const [flipDir, setFlipDir] = useState(1);

  const [editMode, setEditMode] = useState(false);
  const [targetSide, setTargetSide] = useState('right'); // 'left' | 'right' page within active spread
  const [stickerTrayOpen, setStickerTrayOpen] = useState(false);
  const [elements, setElements] = useState([]);
  const [extraSpreads, setExtraSpreads] = useState(0);
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved'

  // Upload directly to a chosen page inside the scrapbook
  const [addingPhotos, setAddingPhotos] = useState(false);
  const [uploadTargetPage, setUploadTargetPage] = useState(null);
  const addMoreInputRef = useRef(null);

  // Inline Per-Photo Editor
  const [editingPhotoId, setEditingPhotoId] = useState(null);
  const [photoDraft, setPhotoDraft] = useState({ caption: '', metaLabel: '', pageNumber: 2 });

  // Lightbox
  const [lightboxIndex, setLightboxIndex] = useState(null);

  // Delete Album Confirmation
  const [deleteAlbumTarget, setDeleteAlbumTarget] = useState(null);
  const [deletingAlbum, setDeletingAlbum] = useState(false);
  const openedInitialRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'all') params.set('category', category);
      if (search.trim()) params.set('search', search.trim());
      if (locationFilter.trim()) params.set('location', locationFilter.trim());
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      const qs = params.toString() ? `?${params.toString()}` : '';
      setAlbums(await call(`/memories${qs}`));
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [call, category, search, locationFilter, dateFrom, dateTo]);

  useEffect(() => {
    const t = setTimeout(load, search || locationFilter ? 240 : 0);
    return () => clearTimeout(t);
  }, [load, search, locationFilter]);

  const openBook = useCallback((album, idx = 0) => {
    setOpenAlbum(album);
    setOpenThemeIdx(idx);
    setSpreadIdx(0);
    setFlipDir(1);
    setEditMode(false);
    setStickerTrayOpen(false);
    setEditingPhotoId(null);
    setTargetSide('right');
    setElements(Array.isArray(album.scrapbookElements) ? album.scrapbookElements : []);
    setExtraSpreads(typeof album.extraSpreads === 'number' ? album.extraSpreads : 0);
    setSaveState('idle');
    setCoverSwungOpen(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setCoverSwungOpen(true));
    });
  }, []);

  const closeBook = useCallback(() => {
    setLightboxIndex(null);
    setStickerTrayOpen(false);
    setEditingPhotoId(null);
    setCoverSwungOpen(false);
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.reducedMotion === 'true';
    setTimeout(() => setOpenAlbum(null), reduced ? 0 : 400);
  }, []);

  useEffect(() => {
    if (!initialAlbumId || loading || openedInitialRef.current === initialAlbumId) return;
    const idx = albums.findIndex((a) => a.id === initialAlbumId);
    if (idx >= 0) {
      openedInitialRef.current = initialAlbumId;
      openBook(albums[idx], idx);
    }
  }, [initialAlbumId, albums, loading, openBook]);

  // Persist scrapbook elements & extraSpreads safely to PostgreSQL (never Base64!)
  const persistScrapbook = useCallback(
    async (nextElements, nextExtraSpreads, quiet = false) => {
      if (!openAlbum) return;
      setSaveState('saving');
      try {
        const updated = await call(`/memories/${openAlbum.id}`, {
          method: 'PATCH',
          body: {
            scrapbookElements: nextElements,
            extraSpreads: nextExtraSpreads,
          },
        });
        setAlbums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        setOpenAlbum(updated);
        setSaveState('saved');
        if (!quiet) notify('Scrapbook saved!');
      } catch {
        setSaveState('idle');
      }
    },
    [call, openAlbum, notify],
  );

  const activePhotos = useMemo(() => {
    if (!openAlbum) return [];
    if (openAlbum.photos?.length > 0) return openAlbum.photos;
    if (openAlbum.imageUrl) {
      return [{ id: 'legacy-cover', url: openAlbum.imageUrl, caption: openAlbum.title, metaLabel: '', pageNumber: 2, legacy: true }];
    }
    return [];
  }, [openAlbum]);

  // Synthesize smart default page assignments (Spread 1 = Pages 1 & 2; subsequent spreads = Pages 3&4, 5&6...)
  const { totalSpreads, photosByPage } = useMemo(() => {
    const map = new Map();
    const put = (pageNum, photoObj) => {
      if (!map.has(pageNum)) map.set(pageNum, []);
      map.get(pageNum).push(photoObj);
    };

    let autoIdx = 0;
    activePhotos.forEach((photo, globalIdx) => {
      const entry = { ...photo, globalIdx };
      if (typeof photo.pageNumber === 'number' && photo.pageNumber >= 1) {
        put(photo.pageNumber, entry);
      } else {
        // Default layout: first photo sits nicely on Spread 1 Right (Page 2), remaining flow 2 per page (Pages 3, 4, 5...)
        const pageNum = autoIdx === 0 ? 2 : 3 + Math.floor((autoIdx - 1) / 2);
        autoIdx++;
        put(pageNum, entry);
      }
    });

    let maxPage = 2; // Always at least Spread 1 (Pages 1 & 2)
    for (const p of map.keys()) maxPage = Math.max(maxPage, p);
    for (const el of elements) maxPage = Math.max(maxPage, el.pageNumber || 1);

    const baseSpreads = Math.ceil(maxPage / 2);
    const total = Math.max(1, baseSpreads, 1 + extraSpreads);
    return { totalSpreads: total, photosByPage: map };
  }, [activePhotos, elements, extraSpreads]);

  const leftPageNum = spreadIdx * 2 + 1;
  const rightPageNum = spreadIdx * 2 + 2;
  const activeTargetPage = targetSide === 'left' ? leftPageNum : rightPageNum;

  const goSpread = useCallback(
    (next) => {
      if (next < 0 || next >= totalSpreads || next === spreadIdx) return;
      setFlipDir(next > spreadIdx ? 1 : -1);
      setSpreadIdx(next);
      setEditingPhotoId(null);
    },
    [totalSpreads, spreadIdx],
  );

  // Keyboard navigation (disabled inside inputs/textareas so zero accidental flips while editing!)
  useEffect(() => {
    if (!openAlbum) return;
    const onKey = (e) => {
      const tag = e.target?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (lightboxIndex !== null) {
        if (e.key === 'Escape') setLightboxIndex(null);
        if (e.key === 'ArrowRight') setLightboxIndex((i) => (i + 1) % activePhotos.length);
        if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i - 1 + activePhotos.length) % activePhotos.length);
        return;
      }
      if (formOpen || deleteAlbumTarget) return;
      if (e.key === 'Escape') {
        if (stickerTrayOpen) setStickerTrayOpen(false);
        else if (editingPhotoId) setEditingPhotoId(null);
        else closeBook();
        return;
      }
      if (typing || editMode) return;
      if (e.key === 'ArrowRight') goSpread(spreadIdx + 1);
      if (e.key === 'ArrowLeft') goSpread(spreadIdx - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openAlbum, lightboxIndex, activePhotos.length, formOpen, deleteAlbumTarget, stickerTrayOpen, editingPhotoId, editMode, closeBook, goSpread, spreadIdx]);

  // Add Scrapbook Elements directly to the active page!
  function addScrapbookItem(type, preset = {}) {
    const pageNum = preset.pageNumber ?? activeTargetPage;
    const id = `sb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const defaults = {
      text: {
        content: 'Write a little memory, inside joke, or highlight from this day...',
        color: 'paper',
        style: 'ruled',
        rotation: 0,
      },
      sticky: {
        content: 'Best part of this day: ...',
        color: STICKY_COLORS[elements.length % STICKY_COLORS.length].key,
        style: 'sticky',
        rotation: elements.length % 2 === 0 ? -2 : 2,
      },
      quote: {
        content: '"The best trips are the ones where we laugh until our stomachs hurt."',
        caption: openAlbum?.location || 'Bestie Quote',
        color: 'paper',
        style: 'quote',
        rotation: 0,
      },
      stamp: {
        content: openAlbum?.location ? `${openAlbum.location.toUpperCase()} · VISITED!` : 'CORE MEMORY UNLOCKED',
        caption: formatShortDate(openAlbum?.memoryDate || todayIso()),
        color: 'lemon',
        style: 'stamp',
        rotation: -4,
      },
      sticker: {
        content: preset.label || 'Besties',
        caption: preset.id || 'heart',
        color: preset.color || 'pink',
        style: 'sticker',
        rotation: elements.length % 2 === 0 ? -5 : 5,
      },
      tape: {
        content: preset.label || 'Washi Tape',
        caption: '',
        color: preset.color || 'chartreuse',
        style: 'tape',
        rotation: elements.length % 2 === 0 ? -3 : 3,
      },
    };

    const base = defaults[type] || defaults.text;
    const newEl = {
      id,
      pageNumber: pageNum,
      type,
      content: base.content,
      caption: base.caption ?? '',
      color: base.color,
      style: base.style,
      x: 50,
      y: 50,
      rotation: base.rotation,
      zIndex: elements.length + 1,
    };

    const next = [...elements, newEl];
    setElements(next);
    setEditMode(true);
    setStickerTrayOpen(false);
    persistScrapbook(next, extraSpreads, true);
    celebrate?.('soft');
  }

  function updateElementLocal(id, patch) {
    setElements((prev) => prev.map((el) => (el.id === id ? { ...el, ...patch } : el)));
    setSaveState('idle');
  }

  function commitElements(nextList) {
    const target = nextList ?? elements;
    setElements(target);
    persistScrapbook(target, extraSpreads, true);
  }

  function deleteElement(id) {
    const next = elements.filter((el) => el.id !== id);
    setElements(next);
    persistScrapbook(next, extraSpreads, true);
  }

  async function handleAddExtraPage() {
    const nextExtra = Math.max(extraSpreads + 1, totalSpreads);
    setExtraSpreads(nextExtra);
    await persistScrapbook(elements, nextExtra, true);
    setFlipDir(1);
    setSpreadIdx(totalSpreads); // Jump smoothly to the newly appended blank spread!
    notify('Added a fresh 2-page scrapbook spread!');
  }

  function triggerPhotoUploadForPage(pageNum) {
    setUploadTargetPage(pageNum);
    addMoreInputRef.current?.click();
  }

  async function handleAddMorePhotos(e) {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length || !openAlbum) return;
    setAddingPhotos(true);
    try {
      const up = await uploadImages(files.slice(0, 15), token);
      const updated = await call(`/memories/${openAlbum.id}/photos`, {
        method: 'POST',
        body: {
          photos: up.files.map((f) => ({
            url: f.url,
            filename: f.filename,
            ...(uploadTargetPage ? { pageNumber: uploadTargetPage } : {}),
          })),
        },
      });
      setAlbums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setOpenAlbum(updated);
      celebrate?.('soft');
      notify(`Taped ${up.files.length} new photo${up.files.length === 1 ? '' : 's'} onto Page ${uploadTargetPage || rightPageNum}!`);
    } catch (err) {
      notify(err.message || 'Upload failed', 'error');
    } finally {
      setAddingPhotos(false);
      setUploadTargetPage(null);
      if (addMoreInputRef.current) addMoreInputRef.current.value = '';
    }
  }

  function startEditPhoto(photo, fallbackPage) {
    setEditingPhotoId(photo.id);
    setPhotoDraft({
      caption: photo.caption || '',
      metaLabel: photo.metaLabel || '',
      pageNumber: photo.pageNumber || fallbackPage,
    });
  }

  async function savePhotoEdit(photo) {
    if (!openAlbum || photo.legacy) return;
    try {
      const updated = await call(`/memories/${openAlbum.id}/photos/${photo.id}`, {
        method: 'PATCH',
        body: {
          caption: photoDraft.caption,
          metaLabel: photoDraft.metaLabel,
          pageNumber: Number(photoDraft.pageNumber) || 2,
        },
      });
      setAlbums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setOpenAlbum(updated);
      setEditingPhotoId(null);
      notify('Photo updated!');
    } catch {
      // handled
    }
  }

  async function handleDeletePhoto(album, photo) {
    try {
      const updated = await call(`/memories/${album.id}/photos/${photo.id}`, { method: 'DELETE' });
      setAlbums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setOpenAlbum(updated);
      setLightboxIndex(null);
      notify('Photo removed from scrapbook');
    } catch {
      // handled
    }
  }

  // Album Create/Edit Modal helpers
  const clearStaged = useCallback(() => {
    setStagedFiles((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.preview));
      return [];
    });
  }, []);

  function stageFiles(fileList) {
    const incoming = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) {
      notify('Please pick JPG, PNG, WebP, or GIF photos', 'error');
      return;
    }
    const next = incoming.slice(0, 15).map((file) => ({
      id: `${Date.now()}-${Math.random()}`,
      file,
      preview: URL.createObjectURL(file),
    }));
    setStagedFiles((prev) => [...prev, ...next].slice(0, 15));
  }

  function removeStaged(id) {
    setStagedFiles((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((p) => p.id !== id);
    });
  }

  function openCreate() {
    clearStaged();
    setEditing(null);
    setForm({ ...EMPTY_FORM, memoryDate: todayIso() });
    setFormOpen(true);
  }

  function openEdit(album) {
    clearStaged();
    setEditing(album);
    setForm({
      title: album.title || '',
      caption: album.caption || '',
      memoryDate: album.memoryDate || todayIso(),
      location: album.location || '',
      category: album.category || 'daily',
      mood: album.mood || '',
      tagsText: (album.tags || []).join(', '),
      featured: Boolean(album.featured),
    });
    setFormOpen(true);
  }

  async function handleSaveAlbum(e) {
    e.preventDefault();
    setSaving(true);
    try {
      let uploadedPhotos = [];
      if (stagedFiles.length > 0) {
        const up = await uploadImages(
          stagedFiles.map((s) => s.file),
          token,
        );
        uploadedPhotos = up.files.map((f) => ({ url: f.url, filename: f.filename }));
      }
      const tags = form.tagsText
        .split(',')
        .map((t) => t.trim().replace(/^#+/, ''))
        .filter(Boolean);

      if (editing) {
        const updated = await call(`/memories/${editing.id}`, {
          method: 'PATCH',
          body: {
            title: form.title,
            caption: form.caption,
            memoryDate: form.memoryDate,
            location: form.location,
            category: form.category,
            mood: form.mood,
            tags,
            featured: form.featured,
            ...(uploadedPhotos.length > 0 ? { addPhotos: uploadedPhotos } : {}),
          },
        });
        setAlbums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        if (openAlbum?.id === updated.id) setOpenAlbum(updated);
        notify('Scrapbook album updated!');
      } else {
        const created = await call('/memories', {
          method: 'POST',
          body: {
            title: form.title,
            caption: form.caption,
            memoryDate: form.memoryDate,
            location: form.location,
            category: form.category,
            mood: form.mood,
            tags,
            featured: form.featured,
            photos: uploadedPhotos,
          },
        });
        setAlbums((prev) => [created, ...prev]);
        celebrate?.('burst');
        notify(
          uploadedPhotos.length > 1
            ? `New scrapbook created with ${uploadedPhotos.length} photos!`
            : 'New scrapbook album added to your shelf!',
        );
      }
      clearStaged();
      setFormOpen(false);
    } catch (err) {
      if (err?.message) notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAlbum() {
    if (!deleteAlbumTarget) return;
    setDeletingAlbum(true);
    try {
      await call(`/memories/${deleteAlbumTarget.id}`, { method: 'DELETE' });
      setAlbums((prev) => prev.filter((a) => a.id !== deleteAlbumTarget.id));
      if (openAlbum?.id === deleteAlbumTarget.id) setOpenAlbum(null);
      setDeleteAlbumTarget(null);
      notify('Scrapbook album deleted');
    } catch {
      // handled
    } finally {
      setDeletingAlbum(false);
    }
  }

  const hasFilters = category !== 'all' || search || locationFilter || dateFrom || dateTo;
  const currentTheme = BOOK_THEMES[openThemeIdx % BOOK_THEMES.length];

  // Render an individual Polaroid with click-to-lightbox + inline edit controls in Edit Mode
  const renderPolaroid = (photo, pageNum) => {
    const idx = photo.globalIdx;
    const tiltClass = idx % 2 === 0 ? 'tilt-left' : 'tilt-right';
    const tapeColor = TAPE_COLORS[idx % TAPE_COLORS.length];
    const isEditingThis = editingPhotoId === photo.id;

    return (
      <motion.div
        key={photo.id}
        className={`polaroid-frame ${editMode ? '' : tiltClass}`}
        initial={{ opacity: 0, y: 10, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: EASE_FLUTTER }}
        onClick={(e) => {
          if (editMode || isEditingThis) {
            e.stopPropagation();
            return;
          }
          setLightboxIndex(idx);
        }}
      >
        <WashiTape color={tapeColor} rotate={idx % 2 === 0 ? -4 : 3} />
        <div className="polaroid-img-wrap">
          <img
            src={resolveMediaUrl(photo.url)}
            alt={photo.caption || openAlbum?.title || 'Memory snapshot'}
            onClick={(e) => {
              e.stopPropagation();
              if (!isEditingThis) setLightboxIndex(idx);
            }}
          />
          {!photo.legacy && editMode && (
            <button
              type="button"
              aria-label="Remove photo"
              title="Remove photo"
              onClick={(e) => {
                e.stopPropagation();
                handleDeletePhoto(openAlbum, photo);
              }}
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                width: 32,
                height: 32,
                borderRadius: '50%',
                border: '2px solid var(--ink)',
                background: 'var(--orange-red-deep)',
                color: '#ffffff',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        {isEditingThis ? (
          <div style={{ display: 'grid', gap: 8 }} onClick={(e) => e.stopPropagation()}>
            <Input
              value={photoDraft.caption}
              onChange={(e) => setPhotoDraft((d) => ({ ...d, caption: e.target.value }))}
              placeholder="Handwritten Polaroid caption..."
              style={{ height: 36, fontSize: '0.9rem' }}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 8 }}>
              <Input
                value={photoDraft.metaLabel}
                onChange={(e) => setPhotoDraft((d) => ({ ...d, metaLabel: e.target.value }))}
                placeholder="Mini date/place tag"
                style={{ height: 36, fontSize: '0.86rem' }}
              />
              <Select
                value={photoDraft.pageNumber}
                onChange={(e) => setPhotoDraft((d) => ({ ...d, pageNumber: Number(e.target.value) }))}
                style={{ height: 36, fontSize: '0.86rem', padding: '0 8px' }}
                aria-label="Move photo to page"
              >
                {Array.from({ length: totalSpreads * 2 }, (_, i) => i + 1).map((p) => (
                  <option key={p} value={p}>
                    Page {p}
                  </option>
                ))}
              </Select>
            </div>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
              <button type="button" className="sb-mini-btn" onClick={() => setEditingPhotoId(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="sb-mini-btn"
                style={{ background: 'var(--green)' }}
                onClick={() => savePhotoEdit(photo)}
              >
                <Check size={13} /> Save
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <span className="hand" style={{ fontSize: '1.35rem', color: 'var(--ink)' }}>
                {photo.caption || openAlbum?.title}
              </span>
              <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--ink-secondary)', flexShrink: 0 }}>
                #{idx + 1}
              </span>
            </div>
            {photo.metaLabel && (
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-secondary)', marginTop: 2 }}>
                {photo.metaLabel}
              </div>
            )}
            {editMode && !photo.legacy && (
              <div className="sb-el-controls" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="sb-mini-btn" onClick={() => startEditPhoto(photo, pageNum)}>
                  <Edit3 size={12} /> Caption / Move Page
                </button>
                <button type="button" className="sb-mini-btn" onClick={() => setLightboxIndex(idx)}>
                  View Big
                </button>
              </div>
            )}
          </div>
        )}
      </motion.div>
    );
  };

  // Render an interactive scrapbook element (text note, sticky note, quote, stamp, sticker, washi tape)
  const renderScrapbookElement = (el) => {
    const bg = COLOR_VAR[el.color] || 'var(--lemon)';
    const StickerIcon = STICKER_ICON_MAP[el.caption] || Sparkles;

    const cycleColor = () => {
      const idx = STICKY_COLORS.findIndex((c) => c.key === el.color);
      const next = STICKY_COLORS[(idx + 1) % STICKY_COLORS.length].key;
      const updated = elements.map((item) => (item.id === el.id ? { ...item, color: next } : item));
      commitElements(updated);
    };

    const cycleTextStyle = () => {
      const styles = ['ruled', 'handwritten', 'typed'];
      const next = styles[(styles.indexOf(el.style || 'ruled') + 1) % styles.length];
      const updated = elements.map((item) => (item.id === el.id ? { ...item, style: next } : item));
      commitElements(updated);
    };

    const nudgeRotate = (delta) => {
      const nextRot = Math.max(-12, Math.min(12, (el.rotation || 0) + delta));
      const updated = elements.map((item) => (item.id === el.id ? { ...item, rotation: nextRot } : item));
      commitElements(updated);
    };

    const moveToOtherSide = () => {
      const other = el.pageNumber % 2 === 1 ? el.pageNumber + 1 : el.pageNumber - 1;
      const updated = elements.map((item) => (item.id === el.id ? { ...item, pageNumber: other } : item));
      commitElements(updated);
    };

    const controls = editMode && (
      <div className="sb-el-controls" onClick={(e) => e.stopPropagation()}>
        {el.type === 'text' && (
          <button type="button" className="sb-mini-btn" onClick={cycleTextStyle}>
            <PenLine size={12} /> Style
          </button>
        )}
        {(el.type === 'sticky' || el.type === 'sticker' || el.type === 'tape' || el.type === 'stamp') && (
          <button type="button" className="sb-mini-btn" onClick={cycleColor}>
            <Palette size={12} /> Color
          </button>
        )}
        <button type="button" className="sb-mini-btn" onClick={() => nudgeRotate(-3)} aria-label="Tilt left">
          <RotateCcw size={12} />
        </button>
        <button type="button" className="sb-mini-btn" onClick={() => nudgeRotate(3)} aria-label="Tilt right">
          <RotateCw size={12} />
        </button>
        <button type="button" className="sb-mini-btn" onClick={moveToOtherSide} title="Swap to opposite page">
          <ArrowLeftRight size={12} /> Swap Side
        </button>
        <button type="button" className="sb-mini-btn danger" onClick={() => deleteElement(el.id)} aria-label="Delete item">
          <Trash2 size={12} />
        </button>
      </div>
    );

    if (el.type === 'sticker') {
      return (
        <motion.div
          key={el.id}
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, rotate: el.rotation || 0 }}
          transition={SPRING_SNAPPY}
          className="sb-element-card sb-element-sticker"
          style={{ background: bg }}
          onClick={(e) => e.stopPropagation()}
        >
          <StickerIcon size={18} strokeWidth={2.4} />
          {editMode ? (
            <input
              className="sb-inline-input"
              style={{ width: 130, padding: '3px 7px' }}
              value={el.content}
              onChange={(e) => updateElementLocal(el.id, { content: e.target.value })}
              onBlur={() => commitElements()}
            />
          ) : (
            <span>{el.content}</span>
          )}
          {controls}
        </motion.div>
      );
    }

    if (el.type === 'tape') {
      return (
        <motion.div
          key={el.id}
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, rotate: el.rotation || 0 }}
          transition={SPRING_SNAPPY}
          className="sb-element-card sb-element-tape"
          style={{ background: bg }}
          onClick={(e) => e.stopPropagation()}
        >
          {editMode ? (
            <input
              className="sb-inline-input"
              style={{ width: 170, padding: '3px 7px' }}
              value={el.content}
              onChange={(e) => updateElementLocal(el.id, { content: e.target.value })}
              onBlur={() => commitElements()}
            />
          ) : (
            <span>{el.content}</span>
          )}
          {controls}
        </motion.div>
      );
    }

    if (el.type === 'stamp') {
      return (
        <motion.div
          key={el.id}
          initial={{ scale: 1.25, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, rotate: el.rotation || -3 }}
          transition={SPRING_SNAPPY}
          className="sb-element-card sb-element-stamp"
          style={{ background: bg }}
          onClick={(e) => e.stopPropagation()}
        >
          <Stamp size={18} strokeWidth={2.3} />
          {editMode ? (
            <div style={{ display: 'grid', gap: 6 }}>
              <input
                className="sb-inline-input"
                value={el.content}
                onChange={(e) => updateElementLocal(el.id, { content: e.target.value })}
                onBlur={() => commitElements()}
                placeholder="Stamp title"
              />
              <input
                className="sb-inline-input"
                value={el.caption || ''}
                onChange={(e) => updateElementLocal(el.id, { caption: e.target.value })}
                onBlur={() => commitElements()}
                placeholder="Date or place"
              />
            </div>
          ) : (
            <div>
              <div style={{ letterSpacing: '0.05em', fontSize: '0.92rem' }}>{el.content}</div>
              {el.caption && <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>{el.caption}</div>}
            </div>
          )}
          {controls}
        </motion.div>
      );
    }

    if (el.type === 'quote') {
      return (
        <motion.div
          key={el.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, rotate: el.rotation || 0 }}
          transition={SPRING_SNAPPY}
          className="sb-element-card sb-element-quote"
          onClick={(e) => e.stopPropagation()}
        >
          {editMode ? (
            <div style={{ display: 'grid', gap: 8 }}>
              <textarea
                className="sb-inline-textarea"
                rows={2}
                value={el.content}
                onChange={(e) => updateElementLocal(el.id, { content: e.target.value })}
                onBlur={() => commitElements()}
              />
              <input
                className="sb-inline-input"
                style={{ fontStyle: 'normal', fontSize: '0.88rem' }}
                value={el.caption || ''}
                onChange={(e) => updateElementLocal(el.id, { caption: e.target.value })}
                onBlur={() => commitElements()}
                placeholder="Attribution or place"
              />
            </div>
          ) : (
            <>
              <div>{el.content}</div>
              {el.caption && (
                <div style={{ fontFamily: 'var(--font-sans)', fontStyle: 'normal', fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: 6 }}>
                  — {el.caption}
                </div>
              )}
            </>
          )}
          {controls}
        </motion.div>
      );
    }

    if (el.type === 'sticky') {
      return (
        <motion.div
          key={el.id}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, rotate: el.rotation || 0 }}
          transition={SPRING_SNAPPY}
          className="sb-element-card sb-element-sticky"
          style={{ background: bg }}
          onClick={(e) => e.stopPropagation()}
        >
          <WashiTape color="var(--paper)" rotate={el.rotation > 0 ? -3 : 3} />
          {editMode ? (
            <textarea
              className="sb-inline-textarea hand"
              style={{ fontSize: '1.38rem' }}
              rows={3}
              value={el.content}
              onChange={(e) => updateElementLocal(el.id, { content: e.target.value })}
              onBlur={() => commitElements()}
            />
          ) : (
            <div className="hand" style={{ fontSize: '1.45rem', lineHeight: 1.25, whiteSpace: 'pre-wrap' }}>
              {el.content}
            </div>
          )}
          {controls}
        </motion.div>
      );
    }

    // Default: Text Note ('ruled' | 'handwritten' | 'typed')
    return (
      <motion.div
        key={el.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0, rotate: el.rotation || 0 }}
        transition={SPRING_SNAPPY}
        className={`sb-element-card sb-element-text style-${el.style || 'ruled'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {editMode ? (
          <textarea
            className="sb-inline-textarea"
            rows={3}
            value={el.content}
            onChange={(e) => updateElementLocal(el.id, { content: e.target.value })}
            onBlur={() => commitElements()}
          />
        ) : (
          <div style={{ whiteSpace: 'pre-wrap' }}>{el.content}</div>
        )}
        {controls}
      </motion.div>
    );
  };

  // Interactive empty-slot scrapbook prompt so NO page is ever an awkward blank void
  const renderEmptyCanvasPrompt = (pageNum, label = 'Decorate this page') => (
    <div className="sb-empty-slot" onClick={(e) => e.stopPropagation()}>
      <div className="hand" style={{ fontSize: '1.45rem', color: 'var(--ink)' }}>
        {label}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button type="button" className="sb-mini-btn" style={{ background: 'var(--sky)' }} onClick={() => triggerPhotoUploadForPage(pageNum)}>
          <ImagePlus size={14} /> + Drop a Photo
        </button>
        <button
          type="button"
          className="sb-mini-btn"
          style={{ background: 'var(--lemon)' }}
          onClick={() => addScrapbookItem('sticky', { pageNumber: pageNum })}
        >
          <StickyNote size={14} /> + Sticky Note
        </button>
        <button
          type="button"
          className="sb-mini-btn"
          style={{ background: 'var(--pink)' }}
          onClick={() => addScrapbookItem('text', { pageNumber: pageNum })}
        >
          <PenLine size={14} /> + Write Note
        </button>
      </div>
    </div>
  );

  // Render any single page (1 = Intro Left, 2 = Story + Hero Photo Right, 3+ = Photo/Scrapbook Pages)
  const renderPage = (pageNum, side) => {
    const pagePhotos = photosByPage.get(pageNum) || [];
    const pageEls = elements.filter((el) => el.pageNumber === pageNum);
    const isLeft = side === 'left';

    return (
      <div
        className={`book-page ${isLeft ? 'book-page-left' : 'book-page-right'}`}
        onClick={() => {
          if (editMode) setTargetSide(side);
        }}
        style={
          editMode && targetSide === side
            ? { boxShadow: 'inset 0 0 0 3px var(--sky-deep)' }
            : undefined
        }
      >
        {pageNum === 1 ? (
          /* PAGE 1 (Spread 1 Left): Clean Editorial Album Cover Intro */
          <>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <Badge tone="sky">{openAlbum.category}</Badge>
              {openAlbum.mood && <Badge tone="pink">{openAlbum.mood}</Badge>}
              <Badge tone="green">
                <Images size={14} /> {activePhotos.length} {activePhotos.length === 1 ? 'Photo' : 'Photos'}
              </Badge>
            </div>

            <h2 style={{ fontSize: 'clamp(1.9rem, 2.7vw, 2.45rem)', lineHeight: 1.12 }}>{openAlbum.title}</h2>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="stamp-tag">
                <Calendar size={15} /> {formatLongDate(openAlbum.memoryDate || openAlbum.createdAt)}
              </span>
              {openAlbum.location && (
                <span className="stamp-tag" style={{ background: 'var(--lemon-soft)' }}>
                  <MapPin size={15} /> {openAlbum.location}
                </span>
              )}
            </div>

            {(openAlbum.tags || []).length > 0 && (
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {openAlbum.tags.map((t, ti) => (
                  <Badge key={t} tone={['lemon', 'pink', 'sky', 'green', 'mango'][ti % 5]}>
                    <Tag size={12} /> #{t}
                  </Badge>
                ))}
              </div>
            )}

            {/* Any Polaroids or Scrapbook Notes added to Page 1 */}
            {pagePhotos.map((photo) => renderPolaroid(photo, pageNum))}
            {pageEls.map((el) => renderScrapbookElement(el))}

            {pageEls.length === 0 && pagePhotos.length === 0 && renderEmptyCanvasPrompt(1, 'Pin a sticky note, quote, or sticker here!')}
          </>
        ) : pageNum === 2 ? (
          /* PAGE 2 (Spread 1 Right): Full-Width Story + Lead Polaroid(s) + Scrapbook Space */
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h3 style={{ fontSize: '1.45rem' }}>Our Story</h3>
              <Badge tone="lemon">Spread 1</Badge>
            </div>

            <p style={{ margin: 0, fontSize: '1.05rem', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
              {openAlbum.caption || 'Every little memory together deserves a page of its own.'}
            </p>

            {pagePhotos.map((photo) => renderPolaroid(photo, pageNum))}
            {pageEls.map((el) => renderScrapbookElement(el))}

            {pagePhotos.length === 0 && renderEmptyCanvasPrompt(2, 'Drop your favorite photo from this day!')}
            {pagePhotos.length > 0 && pageEls.length === 0 && editMode && renderEmptyCanvasPrompt(2, 'Add a note or sticker below!')}
          </>
        ) : (
          /* PAGES 3+: Dedicated Photo & Scrapbook Spreads */
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span className="hand" style={{ fontSize: '1.4rem', color: 'var(--ink-secondary)' }}>
                {isLeft ? openAlbum.location || openAlbum.title : formatShortDate(openAlbum.memoryDate || openAlbum.createdAt)}
              </span>
              <Badge tone={isLeft ? 'chartreuse' : 'pink'}>Page {pageNum}</Badge>
            </div>

            {pagePhotos.map((photo) => renderPolaroid(photo, pageNum))}
            {pageEls.map((el) => renderScrapbookElement(el))}

            {pagePhotos.length === 0 && pageEls.length === 0
              ? renderEmptyCanvasPrompt(pageNum, 'Blank scrapbook page ready for memories!')
              : editMode && renderEmptyCanvasPrompt(pageNum, 'Add another photo, note, or sticker')}
          </>
        )}

        <div className="sb-page-num-foot">
          <span>{pageNum === 1 && !editMode && totalSpreads > 1 ? 'Swipe edge or press → to flip' : ''}</span>
          <span>Page {pageNum}</span>
        </div>
      </div>
    );
  };

  return (
    <div>
      <PageHeader
        eyebrow="Interactive 3D Keepsake Bookshelf"
        title="Our Memories"
        subtitle="Open any color-blocked journal to flip through balanced two-page spreads, tape Polaroids, and decorate pages with sticky notes & stickers."
        actions={
          <Button onClick={openCreate}>
            <Plus size={18} /> New Album
          </Button>
        }
      />

      {/* Filter Bar */}
      <Card padded style={{ marginBottom: 26, padding: '18px 20px' }}>
        <div style={{ display: 'grid', gap: 14 }}>
          <FilterTabs options={CATEGORIES} value={category} onChange={setCategory} layoutGroup="memories-cat" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Search size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink)' }} />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search albums, stories, or tags..."
                aria-label="Search memories"
                style={{ paddingLeft: 40 }}
              />
            </div>
            <Input
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Filter by city / spot..."
              aria-label="Filter by location"
            />
            <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} aria-label="From date" title="From date" />
            <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} aria-label="To date" title="To date" />
            {hasFilters && (
              <Button
                variant="pink"
                size="sm"
                onClick={() => {
                  setCategory('all');
                  setSearch('');
                  setLocationFilter('');
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Color-Blocked Hardcover Bookshelf Grid */}
      {loading ? (
        <div className="bookshelf-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} padded>
              <Skeleton height={200} style={{ marginBottom: 14 }} />
              <Skeleton height={24} width="72%" style={{ marginBottom: 8 }} />
              <Skeleton height={16} width="52%" />
            </Card>
          ))}
        </div>
      ) : albums.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={hasFilters ? 'No matching scrapbooks on the shelf' : 'Your bookshelf is waiting!'}
          description={
            hasFilters
              ? 'Try clearing a filter to reveal all your saved memory books.'
              : 'Create your first hardcover memory album and drop in multiple snapshots from your favorite hangout.'
          }
          action={<Button onClick={openCreate}>Create First Scrapbook</Button>}
        />
      ) : (
        <div className="bookshelf-grid">
          {albums.map((album, idx) => {
            const theme = BOOK_THEMES[idx % BOOK_THEMES.length];
            const tapeColor = TAPE_COLORS[(idx + 2) % TAPE_COLORS.length];
            return (
              <ScrollReveal key={album.id} delay={Math.min(idx * 0.04, 0.2)}>
                <motion.button
                  type="button"
                  className="book-card"
                  style={{ '--book-bg': theme.bg, '--book-spine': theme.spine }}
                  whileHover={{ x: -3, y: -6, rotate: idx % 2 === 0 ? -1.1 : 1.1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => openBook(album, idx)}
                >
                  <div className="book-spine" aria-hidden="true" />
                  <div className="book-cover-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Badge tone={theme.badge}>{album.category}</Badge>
                      <Badge tone="paper">
                        <Images size={14} /> {album.photoCount || 0} {album.photoCount === 1 ? 'snap' : 'snaps'}
                      </Badge>
                    </div>

                    <div className="book-cover-polaroid">
                      <WashiTape color={tapeColor} rotate={idx % 2 === 0 ? -3 : 4} />
                      {album.imageUrl ? (
                        <img src={resolveMediaUrl(album.imageUrl)} alt={album.title} />
                      ) : (
                        <div
                          style={{
                            aspectRatio: '4 / 3',
                            display: 'grid',
                            placeItems: 'center',
                            background: 'var(--canvas)',
                            borderRadius: 4,
                            border: '1.5px dashed var(--ink)',
                          }}
                        >
                          <Camera size={30} />
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 style={{ fontSize: '1.3rem', marginBottom: 4 }}>{album.title}</h3>
                      <div className="hand" style={{ fontSize: '1.28rem', color: 'var(--ink)' }}>
                        {formatShortDate(album.memoryDate || album.createdAt)}
                      </div>
                    </div>

                    {album.location && (
                      <div>
                        <span className="stamp-tag">
                          <MapPin size={14} /> {album.location}
                        </span>
                      </div>
                    )}

                    {album.tags?.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
                        {album.tags.slice(0, 3).map((t) => (
                          <Badge key={t} tone="paper">
                            #{t}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.button>
              </ScrollReveal>
            );
          })}
        </div>
      )}

      {/* ====================================================================
          FULL-SPREAD 3D HARDCOVER SCRAPBOOK + INTERACTIVE SCRAPBOOK EDITOR
          ==================================================================== */}
      <AnimatePresence>
        {openAlbum && (
          <motion.div
            className="scrapbook-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`${openAlbum.title} scrapbook`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeBook();
            }}
          >
            {/* Top Bar */}
            <div className="scrapbook-topbar">
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <Badge tone="lemon">
                  <BookOpen size={15} /> {openAlbum.title}
                </Badge>
                <Badge tone="sky">
                  Pages {leftPageNum}–{rightPageNum} of {totalSpreads * 2}
                </Badge>
                {saveState === 'saving' && <Badge tone="mango">Saving...</Badge>}
                {saveState === 'saved' && (
                  <Badge tone="green">
                    <Check size={13} /> Saved
                  </Badge>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  ref={addMoreInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAddMorePhotos}
                  style={{ display: 'none' }}
                />
                <Button
                  variant={editMode ? 'primary' : 'pink'}
                  size="sm"
                  onClick={() => {
                    setEditMode((v) => !v);
                    setStickerTrayOpen(false);
                  }}
                >
                  <PenLine size={16} /> {editMode ? 'Done Editing' : 'Edit Scrapbook'}
                </Button>
                <Button variant="green" size="sm" disabled={addingPhotos} onClick={() => triggerPhotoUploadForPage(activeTargetPage)}>
                  <ImagePlus size={16} /> {addingPhotos ? 'Uploading...' : 'Add Photos'}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => openEdit(openAlbum)}>
                  <Edit3 size={16} /> Edit Info
                </Button>
                <Button variant="danger" size="sm" onClick={() => setDeleteAlbumTarget(openAlbum)}>
                  <Trash2 size={16} /> Delete
                </Button>
                <Button variant="lemon" size="sm" onClick={closeBook}>
                  <X size={17} /> Close Book
                </Button>
              </div>
            </div>

            {/* Playful Compact Scrapbook Action Toolbar (Visible when Edit Scrapbook is ON) */}
            <AnimatePresence>
              {editMode && (
                <motion.div
                  className="scrapbook-edit-bar"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={SPRING_SNAPPY}
                >
                  <div className="sb-tool-group">
                    <span style={{ fontWeight: 800, fontSize: '0.88rem' }}>Add to:</span>
                    <button
                      type="button"
                      className="sb-mini-btn"
                      style={{ background: targetSide === 'left' ? 'var(--sky)' : 'var(--white)' }}
                      onClick={() => setTargetSide('left')}
                    >
                      Left (P{leftPageNum})
                    </button>
                    <button
                      type="button"
                      className="sb-mini-btn"
                      style={{ background: targetSide === 'right' ? 'var(--sky)' : 'var(--white)' }}
                      onClick={() => setTargetSide('right')}
                    >
                      Right (P{rightPageNum})
                    </button>
                  </div>

                  <div className="sb-tool-group">
                    <Button variant="sky" size="sm" onClick={() => triggerPhotoUploadForPage(activeTargetPage)}>
                      <ImagePlus size={15} /> + Photo
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => addScrapbookItem('text')}>
                      <PenLine size={15} /> + Text Note
                    </Button>
                    <Button variant="lemon" size="sm" onClick={() => addScrapbookItem('sticky')}>
                      <StickyNote size={15} /> + Sticky Note
                    </Button>
                    <Button variant="mango" size="sm" onClick={() => addScrapbookItem('quote')}>
                      <Quote size={15} /> + Quote
                    </Button>
                    <Button variant="green" size="sm" onClick={() => addScrapbookItem('stamp')}>
                      <Stamp size={15} /> + Stamp
                    </Button>
                    <Button variant="pink" size="sm" onClick={() => setStickerTrayOpen((v) => !v)}>
                      <Sticker size={15} /> + Sticker / Tape
                    </Button>
                    <Button variant="secondary" size="sm" onClick={handleAddExtraPage}>
                      <FilePlus2 size={15} /> + Add Page
                    </Button>
                    <Button size="sm" onClick={() => persistScrapbook(elements, extraSpreads, false)}>
                      <Save size={15} /> Save
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Sticker & Washi Tape Mini Picker */}
            <AnimatePresence>
              {editMode && stickerTrayOpen && (
                <motion.div
                  className="sb-sticker-tray"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  <strong style={{ fontSize: '0.88rem', marginRight: 4 }}>Tap to stick onto Page {activeTargetPage}:</strong>
                  {STICKER_PRESETS.map((preset) => {
                    const Icon = preset.icon;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className="sb-mini-btn"
                        style={{ background: COLOR_VAR[preset.color] }}
                        onClick={() => addScrapbookItem(preset.type, preset)}
                      >
                        <Icon size={14} /> {preset.label}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            {/* 3D Perspective Full-Width Open Two-Page Book */}
            <motion.div
              className="book-stage"
              initial={{ scale: 0.94, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 14 }}
              transition={SPRING_SNAPPY}
            >
              <div className="book-3d-shell" style={{ '--book-bg': currentTheme.bg, '--book-spine': currentTheme.spine }}>
                <div className="book-open-spread">
                  <AnimatePresence mode="wait" custom={flipDir}>
                    <motion.div
                      key={`${openAlbum.id}-spread-${spreadIdx}`}
                      className="spread-content-wrap"
                      style={{ willChange: 'transform, opacity' }}
                      drag={!editMode && totalSpreads > 1 ? 'x' : false}
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.14}
                      onDragEnd={(_, info) => {
                        if (editMode) return;
                        if (info.offset.x < -70) goSpread(spreadIdx + 1);
                        else if (info.offset.x > 70) goSpread(spreadIdx - 1);
                      }}
                      initial={{ opacity: 0, x: flipDir > 0 ? 48 : -48, rotateY: flipDir > 0 ? 9 : -9 }}
                      animate={{ opacity: 1, x: 0, rotateY: 0 }}
                      exit={{ opacity: 0, x: flipDir > 0 ? -48 : 48, rotateY: flipDir > 0 ? -9 : 9 }}
                      transition={{ duration: 0.28, ease: EASE_FLUTTER }}
                    >
                      {renderPage(leftPageNum, 'left')}
                      {renderPage(rightPageNum, 'right')}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* 3D Swinging Front Hardcover */}
                <div className={`book-hardcover-flap${coverSwungOpen ? ' open' : ''}`} aria-hidden="true">
                  <div className="book-hardcover-front">
                    <Badge tone="lemon">BESTIE SCRAPBOOK</Badge>
                    <h2 style={{ fontSize: '2rem', color: 'var(--ink)' }}>{openAlbum.title}</h2>
                    <span className="hand" style={{ fontSize: '1.55rem', color: 'var(--ink)' }}>
                      {formatLongDate(openAlbum.memoryDate || openAlbum.createdAt)}
                    </span>
                  </div>
                  <div className="book-hardcover-back" />
                </div>
              </div>
            </motion.div>

            {/* Bottom Page-Turn Controls */}
            <div className="scrapbook-controls">
              <Button variant="secondary" disabled={spreadIdx <= 0} onClick={() => goSpread(spreadIdx - 1)}>
                <ChevronLeft size={19} /> Previous Spread
              </Button>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
                {Array.from({ length: totalSpreads }, (_, i) => (
                  <motion.button
                    key={i}
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    aria-label={`Go to spread ${i + 1}`}
                    onClick={() => goSpread(i)}
                    style={{
                      minWidth: 40,
                      height: 38,
                      padding: '0 10px',
                      borderRadius: 10,
                      border: '2px solid var(--ink)',
                      background: i === spreadIdx ? 'var(--lemon)' : 'var(--paper)',
                      fontWeight: 800,
                      cursor: 'pointer',
                      boxShadow: i === spreadIdx ? '3px 3px 0px var(--ink)' : 'none',
                    }}
                  >
                    {i * 2 + 1}–{i * 2 + 2}
                  </motion.button>
                ))}
              </div>
              <Button variant="lemon" disabled={spreadIdx >= totalSpreads - 1} onClick={() => goSpread(spreadIdx + 1)}>
                Next Spread <ChevronRight size={19} />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen High-Contrast Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && activePhotos[lightboxIndex] && (
          <motion.div
            className="lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Photo viewer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxIndex(null);
            }}
          >
            <div style={{ position: 'fixed', top: 20, right: 24, display: 'flex', gap: 10, alignItems: 'center' }}>
              <Badge tone="lemon">
                {lightboxIndex + 1} / {activePhotos.length}
              </Badge>
              <Button variant="secondary" icon onClick={() => setLightboxIndex(null)} aria-label="Close lightbox">
                <X size={20} />
              </Button>
            </div>

            {activePhotos.length > 1 && (
              <>
                <Button
                  variant="lemon"
                  icon
                  aria-label="Previous photo"
                  onClick={() => setLightboxIndex((i) => (i - 1 + activePhotos.length) % activePhotos.length)}
                  style={{ position: 'fixed', left: 20, top: '50%', transform: 'translateY(-50%)' }}
                >
                  <ChevronLeft size={22} />
                </Button>
                <Button
                  variant="lemon"
                  icon
                  aria-label="Next photo"
                  onClick={() => setLightboxIndex((i) => (i + 1) % activePhotos.length)}
                  style={{ position: 'fixed', right: 20, top: '50%', transform: 'translateY(-50%)' }}
                >
                  <ChevronRight size={22} />
                </Button>
              </>
            )}

            <motion.div
              className="lightbox-stage"
              key={activePhotos[lightboxIndex].id}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={SPRING_SNAPPY}
            >
              <img
                src={resolveMediaUrl(activePhotos[lightboxIndex].url)}
                alt={activePhotos[lightboxIndex].caption || openAlbum?.title || 'Memory photo'}
              />
            </motion.div>

            <div style={{ color: '#ffffff', textAlign: 'center' }}>
              <div className="hand" style={{ fontSize: '1.6rem', color: 'var(--lemon)' }}>
                {activePhotos[lightboxIndex].caption || openAlbum?.title}
              </div>
              {openAlbum?.location && (
                <div style={{ fontSize: '0.96rem', fontWeight: 600 }}>
                  {openAlbum.location} · {formatLongDate(openAlbum.memoryDate || openAlbum.createdAt)}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create / Edit Album Info Modal */}
      <Modal
        open={formOpen}
        onClose={() => {
          clearStaged();
          setFormOpen(false);
        }}
        size="lg"
        title={editing ? 'Edit Scrapbook Album' : 'Create a New Scrapbook Album'}
        subtitle="Drop multiple photos into the tray, preview your Polaroids, and add it to the bookshelf."
      >
        <form className="form-grid" onSubmit={handleSaveAlbum}>
          <Field
            label={editing ? 'Tape more photos into this book (optional)' : 'Drop your snaps here (up to 15 photos)'}
            hint="JPG, PNG, WebP, or GIF · saved safely to disk storage"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => {
                stageFiles(e.target.files);
                e.target.value = '';
              }}
              style={{ display: 'none' }}
            />
            <div
              className={`scrapbook-tray${dragging ? ' dragging' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                stageFiles(e.dataTransfer.files);
              }}
            >
              <WashiTape color="var(--pink)" rotate={-4} style={{ left: '22%' }} />
              <WashiTape color="var(--sky)" rotate={4} style={{ left: '78%' }} />
              <Upload size={30} strokeWidth={2.2} style={{ margin: '0 auto 8px' }} />
              <div style={{ fontWeight: 800, fontSize: '1.08rem' }}>
                {dragging ? 'Drop your snaps right in!' : 'Drop your snaps here, or click to select multiple photos'}
              </div>
              <div style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)', marginTop: 4, fontWeight: 600 }}>
                {stagedFiles.length > 0
                  ? `${stagedFiles.length} Polaroid${stagedFiles.length === 1 ? '' : 's'} ready for the book!`
                  : 'First photo becomes the hardcover Polaroid'}
              </div>
            </div>

            {stagedFiles.length > 0 && (
              <div className="preview-strip">
                {stagedFiles.map((s) => (
                  <div key={s.id} className="preview-tile">
                    <img src={s.preview} alt={s.file.name} />
                    <button
                      type="button"
                      className="preview-remove"
                      onClick={() => removeStaged(s.id)}
                      aria-label={`Remove ${s.file.name}`}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Field>

          <Field label="Album title" htmlFor="mem-title">
            <Input
              id="mem-title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Dreaming of Bali"
              maxLength={120}
              required
            />
          </Field>

          <Field label="Story / caption" htmlFor="mem-caption">
            <Textarea
              id="mem-caption"
              value={form.caption}
              onChange={(e) => setForm((f) => ({ ...f, caption: e.target.value }))}
              placeholder="Write down the laughs, inside jokes, and little details..."
              maxLength={1500}
            />
          </Field>

          <div className="form-row-2">
            <Field label="Date" htmlFor="mem-date">
              <Input
                id="mem-date"
                type="date"
                value={form.memoryDate}
                onChange={(e) => setForm((f) => ({ ...f, memoryDate: e.target.value }))}
              />
            </Field>
            <Field label="Location" htmlFor="mem-location">
              <Input
                id="mem-location"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="e.g. Bali, Indonesia"
                maxLength={100}
              />
            </Field>
          </div>

          <div className="form-row-2">
            <Field label="Category" htmlFor="mem-category">
              <Select
                id="mem-category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {CATEGORIES.filter((c) => c.value !== 'all').map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tags (comma-separated)" htmlFor="mem-tags">
              <Input
                id="mem-tags"
                value={form.tagsText}
                onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
                placeholder="bali, beach, sunset"
              />
            </Field>
          </div>

          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <Button
              variant="secondary"
              onClick={() => {
                clearStaged();
                setFormOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving Scrapbook...' : editing ? 'Save Changes' : 'Add Book to Shelf'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteAlbumTarget)}
        onClose={() => setDeleteAlbumTarget(null)}
        onConfirm={handleDeleteAlbum}
        busy={deletingAlbum}
        title="Delete this entire scrapbook?"
        description={`"${deleteAlbumTarget?.title}" and all of its photos will be permanently deleted.`}
      />
    </div>
  );
}
