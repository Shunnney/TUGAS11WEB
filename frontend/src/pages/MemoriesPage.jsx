import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ImagePlus,
  Images,
  MapPin,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { resolveMediaUrl, uploadImages } from '../api';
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
  Select,
  Skeleton,
  Textarea,
} from '../components/ui';
import { formatLongDate, formatShortDate, todayIso } from '../utils/dates';

const CATEGORIES = [
  { value: 'all', label: 'All Albums' },
  { value: 'travel', label: 'Trips & Getaways' },
  { value: 'food', label: 'Cafe & Food Dates' },
  { value: 'daily', label: 'Random Hangouts' },
  { value: 'reunions', label: 'Reunions' },
  { value: 'milestones', label: 'Birthdays & Milestones' },
  { value: 'calls', label: 'Video Calls' },
];

const CATEGORY_BADGE_TONE = {
  travel: 'mint',
  food: 'peach',
  daily: 'rose',
  reunions: 'lavender',
  milestones: 'butter',
  calls: 'lavender',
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

export default function MemoriesPage({ call, token, notify }) {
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
  const [stagedFiles, setStagedFiles] = useState([]); // { id, file, preview }
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  // Album Viewer Modal + Add More Photos + Lightbox
  const [activeAlbum, setActiveAlbum] = useState(null);
  const [addingPhotos, setAddingPhotos] = useState(false);
  const addMoreInputRef = useRef(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  // Delete dialogs
  const [deleteAlbumTarget, setDeleteAlbumTarget] = useState(null);
  const [deletingAlbum, setDeletingAlbum] = useState(false);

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
      const data = await call(`/memories${qs}`);
      setAlbums(data);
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

  // Clean up object URLs on unmount/close
  const clearStaged = useCallback(() => {
    setStagedFiles((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.preview));
      return [];
    });
  }, []);

  function stageFiles(fileList) {
    const incoming = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) {
      notify('Please choose valid image files (JPG, PNG, WebP, GIF)', 'error');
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
        if (activeAlbum?.id === updated.id) setActiveAlbum(updated);
        notify('Memory album updated!');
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
        notify(
          uploadedPhotos.length > 1
            ? `Album created with ${uploadedPhotos.length} photos!`
            : 'Memory album created!',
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

  async function handleAddMorePhotos(e) {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length || !activeAlbum) return;
    setAddingPhotos(true);
    try {
      const up = await uploadImages(files.slice(0, 15), token);
      const updated = await call(`/memories/${activeAlbum.id}/photos`, {
        method: 'POST',
        body: { photos: up.files.map((f) => ({ url: f.url, filename: f.filename })) },
      });
      setAlbums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setActiveAlbum(updated);
      notify(`Added ${up.files.length} photo${up.files.length === 1 ? '' : 's'} to "${updated.title}"`);
    } catch (err) {
      notify(err.message || 'Could not upload photos', 'error');
    } finally {
      setAddingPhotos(false);
      if (addMoreInputRef.current) addMoreInputRef.current.value = '';
    }
  }

  async function handleDeletePhoto(album, photo) {
    try {
      const updated = await call(`/memories/${album.id}/photos/${photo.id}`, { method: 'DELETE' });
      setAlbums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setActiveAlbum(updated);
      setLightboxIndex(null);
      notify('Photo removed from album');
    } catch {
      // handled
    }
  }

  async function handleDeleteAlbum() {
    if (!deleteAlbumTarget) return;
    setDeletingAlbum(true);
    try {
      await call(`/memories/${deleteAlbumTarget.id}`, { method: 'DELETE' });
      setAlbums((prev) => prev.filter((a) => a.id !== deleteAlbumTarget.id));
      if (activeAlbum?.id === deleteAlbumTarget.id) setActiveAlbum(null);
      setDeleteAlbumTarget(null);
      notify('Album deleted');
    } catch {
      // handled
    } finally {
      setDeletingAlbum(false);
    }
  }

  // Photos list for active album (with legacy single-image fallback)
  const activePhotos = activeAlbum
    ? activeAlbum.photos?.length > 0
      ? activeAlbum.photos
      : activeAlbum.imageUrl
        ? [{ id: 'legacy-cover', url: activeAlbum.imageUrl, caption: activeAlbum.title, legacy: true }]
        : []
    : [];

  // Keyboard navigation in Lightbox
  useEffect(() => {
    if (lightboxIndex === null || activePhotos.length === 0) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i + 1) % activePhotos.length);
      if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i - 1 + activePhotos.length) % activePhotos.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, activePhotos.length]);

  const hasFilters = category !== 'all' || search || locationFilter || dateFrom || dateTo;

  return (
    <div>
      <PageHeader
        eyebrow="Digital Scrapbook & Photo Albums"
        title="Our Memories"
        subtitle="Create multi-photo albums for trips, cafe dates, birthdays, and spontaneous hangouts — persisted in your gallery."
        actions={
          <Button onClick={openCreate}>
            <Plus size={18} /> New Memory Album
          </Button>
        }
      />

      {/* Category + Search + Location + Date Filters */}
      <div className="filter-bar-card">
        <FilterTabs options={CATEGORIES} value={category} onChange={setCategory} />
        <div className="filter-inputs-row">
          <div className="search-wrap">
            <Search size={17} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search albums, captions, or #tags..."
              aria-label="Search memories"
            />
          </div>
          <Input
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            placeholder="Filter by location (e.g. Bandung)"
            aria-label="Filter by location"
          />
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
            title="From date"
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
            title="To date"
          />
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCategory('all');
                setSearch('');
                setLocationFilter('');
                setDateFrom('');
                setDateTo('');
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Albums Masonry Grid */}
      {loading ? (
        <div className="albums-masonry">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} padded>
              <Skeleton height={210} style={{ marginBottom: 14 }} />
              <Skeleton height={22} width="72%" style={{ marginBottom: 8 }} />
              <Skeleton height={16} width="52%" />
            </Card>
          ))}
        </div>
      ) : albums.length === 0 ? (
        <EmptyState
          icon={Images}
          title={hasFilters ? 'No matching memory albums' : 'Start your first photo album'}
          description={
            hasFilters
              ? 'Try clearing one of your filters to see all saved albums.'
              : 'Select multiple pictures at once or drag and drop photos from your last cafe date or trip.'
          }
          action={<Button onClick={openCreate}>Upload Photos</Button>}
        />
      ) : (
        <div className="albums-masonry">
          {albums.map((album, idx) => {
            const wide = album.featured || (albums.length >= 4 && idx === 0);
            const catTone = CATEGORY_BADGE_TONE[album.category] || 'rose';
            return (
              <button
                key={album.id}
                type="button"
                className={`album-card${wide ? ' wide' : ''}`}
                onClick={() => setActiveAlbum(album)}
              >
                <div className="album-cover">
                  {album.imageUrl ? (
                    <img src={resolveMediaUrl(album.imageUrl)} alt={album.title} />
                  ) : (
                    <div
                      style={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        color: 'var(--berry)',
                      }}
                    >
                      <Camera size={32} strokeWidth={1.6} />
                      <span style={{ fontWeight: 600 }}>Open album to add photos</span>
                    </div>
                  )}

                  <span className="album-cat-pill">
                    <Badge tone={catTone}>{album.category}</Badge>
                  </span>

                  <span className="album-photo-count">
                    <Images size={14} /> {album.photoCount || 0} {album.photoCount === 1 ? 'photo' : 'photos'}
                  </span>
                </div>

                <div style={{ padding: '0 4px' }}>
                  <h3 className="album-title">{album.title}</h3>
                  {album.caption && <p className="album-caption">{album.caption}</p>}

                  {album.tags?.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                      {album.tags.slice(0, 4).map((t) => (
                        <Badge key={t} tone="neutral">
                          #{t}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="album-meta">
                    <span>
                      <Calendar size={14} /> {formatShortDate(album.memoryDate || album.createdAt)}
                    </span>
                    {album.location && (
                      <span>
                        <MapPin size={14} /> {album.location}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Album Viewer Modal — Multi-Photo Masonry + Add More + Delete Individual Photo */}
      <Modal
        open={Boolean(activeAlbum)}
        onClose={() => {
          setActiveAlbum(null);
          setLightboxIndex(null);
        }}
        size="xl"
        title={activeAlbum?.title || ''}
        subtitle={
          activeAlbum
            ? [
                formatLongDate(activeAlbum.memoryDate || activeAlbum.createdAt),
                activeAlbum.location,
                `${activePhotos.length} ${activePhotos.length === 1 ? 'photo' : 'photos'}`,
              ]
                .filter(Boolean)
                .join(' · ')
            : ''
        }
        footer={
          activeAlbum && (
            <>
              <Button variant="danger" size="sm" onClick={() => setDeleteAlbumTarget(activeAlbum)}>
                <Trash2 size={15} /> Delete Album
              </Button>
              <Button variant="secondary" size="sm" onClick={() => openEdit(activeAlbum)}>
                <Edit3 size={15} /> Edit Album
              </Button>
              <input
                ref={addMoreInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAddMorePhotos}
                style={{ display: 'none' }}
              />
              <Button
                variant="lavender"
                size="sm"
                disabled={addingPhotos}
                onClick={() => addMoreInputRef.current?.click()}
              >
                <ImagePlus size={16} /> {addingPhotos ? 'Uploading...' : 'Add More Photos'}
              </Button>
              <Button size="sm" onClick={() => setActiveAlbum(null)}>
                Done
              </Button>
            </>
          )
        }
      >
        {activeAlbum && (
          <div style={{ display: 'grid', gap: 18 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Badge tone={CATEGORY_BADGE_TONE[activeAlbum.category] || 'rose'}>{activeAlbum.category}</Badge>
              {activeAlbum.mood && <Badge tone="lavender">{activeAlbum.mood}</Badge>}
              {(activeAlbum.tags || []).map((t) => (
                <Badge key={t} tone="neutral">
                  <Tag size={12} /> {t}
                </Badge>
              ))}
            </div>

            {activeAlbum.caption && (
              <p style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '1.02rem', color: 'var(--text-secondary)' }}>
                {activeAlbum.caption}
              </p>
            )}

            {activePhotos.length === 0 ? (
              <EmptyState
                icon={ImagePlus}
                title="No photos in this album yet"
                description='Click "Add More Photos" below to upload one or many snapshots into this album.'
                action={
                  <Button variant="soft" onClick={() => addMoreInputRef.current?.click()}>
                    <Upload size={16} /> Upload Photos
                  </Button>
                }
              />
            ) : (
              <div className="album-photo-grid">
                {activePhotos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="album-photo-item"
                    onClick={() => setLightboxIndex(idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setLightboxIndex(idx);
                      }
                    }}
                  >
                    <img src={resolveMediaUrl(photo.url)} alt={photo.caption || activeAlbum.title} />
                    {!photo.legacy && (
                      <button
                        type="button"
                        className="photo-delete-btn"
                        aria-label="Delete this photo"
                        title="Delete this photo"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePhoto(activeAlbum, photo);
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Fullscreen Photo Lightbox with Album Navigation */}
      {lightboxIndex !== null && activePhotos[lightboxIndex] && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Photo lightbox"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
        >
          <div style={{ position: 'fixed', top: 20, right: 24, display: 'flex', gap: 10, alignItems: 'center' }}>
            <Badge tone="berry">
              {lightboxIndex + 1} / {activePhotos.length}
            </Badge>
            <Button
              variant="secondary"
              icon
              onClick={() => setLightboxIndex(null)}
              aria-label="Close lightbox"
            >
              <X size={20} />
            </Button>
          </div>

          {activePhotos.length > 1 && (
            <>
              <button
                type="button"
                className="lightbox-nav lightbox-prev"
                aria-label="Previous photo"
                onClick={() => setLightboxIndex((i) => (i - 1 + activePhotos.length) % activePhotos.length)}
              >
                <ChevronLeft size={26} />
              </button>
              <button
                type="button"
                className="lightbox-nav lightbox-next"
                aria-label="Next photo"
                onClick={() => setLightboxIndex((i) => (i + 1) % activePhotos.length)}
              >
                <ChevronRight size={26} />
              </button>
            </>
          )}

          <div className="lightbox-stage">
            <img
              src={resolveMediaUrl(activePhotos[lightboxIndex].url)}
              alt={activePhotos[lightboxIndex].caption || activeAlbum?.title || 'Memory photo'}
            />
          </div>

          <div style={{ color: '#ffffff', textAlign: 'center', maxWidth: 680 }}>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.25rem', fontWeight: 700 }}>
              {activeAlbum?.title}
            </div>
            {activeAlbum?.location && (
              <div style={{ fontSize: '0.92rem', opacity: 0.85, marginTop: 2 }}>
                {activeAlbum.location} · {formatLongDate(activeAlbum.memoryDate || activeAlbum.createdAt)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Memory Album Modal with Multi-Photo Drag & Drop */}
      <Modal
        open={formOpen}
        onClose={() => {
          clearStaged();
          setFormOpen(false);
        }}
        size="lg"
        title={editing ? 'Edit memory album' : 'Create a new memory album'}
        subtitle="Upload multiple photos at once, preview them, and organize your scrapbook."
      >
        <form className="form-grid" onSubmit={handleSaveAlbum}>
          {/* Drag and Drop Multi-Photo Picker */}
          <Field
            label={editing ? 'Add more photos to this album (optional)' : 'Upload photos (select or drag multiple)'}
            hint="Up to 15 images at once · JPG, PNG, WebP, or GIF (max 8 MB each)"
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
              className={`dropzone${dragging ? ' dragging' : ''}`}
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
              <Upload size={28} style={{ color: 'var(--berry)', margin: '0 auto 8px' }} />
              <div style={{ fontWeight: 700, fontSize: '1.02rem', color: 'var(--text)' }}>
                Drag &amp; drop photos here, or click to select multiple files
              </div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                {stagedFiles.length > 0
                  ? `${stagedFiles.length} photo${stagedFiles.length === 1 ? '' : 's'} ready to upload`
                  : 'First uploaded photo becomes the album cover'}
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
              placeholder="e.g. Bandung Cafe Hopping Weekend"
              maxLength={120}
              required
            />
          </Field>

          <Field label="Caption / Story" htmlFor="mem-caption">
            <Textarea
              id="mem-caption"
              value={form.caption}
              onChange={(e) => setForm((f) => ({ ...f, caption: e.target.value }))}
              placeholder="What happened, what made you laugh, and the little details you never want to forget..."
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
                placeholder="e.g. Bandung, Indonesia"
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
                placeholder="matcha, weekend, polaroid"
              />
            </Field>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.96rem', cursor: 'pointer', fontWeight: 500 }}>
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
            />
            Feature this album as a wider spotlight card in the gallery
          </label>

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
              {saving ? 'Uploading & Saving...' : editing ? 'Save Changes' : 'Create Album'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteAlbumTarget)}
        onClose={() => setDeleteAlbumTarget(null)}
        onConfirm={handleDeleteAlbum}
        busy={deletingAlbum}
        title="Delete this entire album?"
        description={`"${deleteAlbumTarget?.title}" and all of its photos will be permanently deleted.`}
      />
    </div>
  );
}
