import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { resolveMediaUrl, uploadImage } from '../../api';
import { getInitials } from '../../utils/dates';

export const SPRING_SNAPPY = { type: 'spring', stiffness: 360, damping: 28, mass: 0.78 };
export const SPRING_GENTLE = { type: 'spring', stiffness: 260, damping: 26, mass: 0.85 };
export const EASE_FLUTTER = [0.2, 0.9, 0.3, 1];

export const POP_PALETTE = [
  { bg: 'var(--sky)', deep: 'var(--sky-deep)', soft: 'var(--sky-soft)', name: 'sky' },
  { bg: 'var(--green)', deep: 'var(--green-deep)', soft: 'var(--green-soft)', name: 'green' },
  { bg: 'var(--mango)', deep: 'var(--mango-deep)', soft: 'var(--mango-soft)', name: 'mango' },
  { bg: 'var(--pink)', deep: 'var(--pink-deep)', soft: 'var(--pink-soft)', name: 'pink' },
  { bg: 'var(--lemon)', deep: 'var(--lemon-deep)', soft: 'var(--lemon-soft)', name: 'lemon' },
  { bg: 'var(--chartreuse)', deep: 'var(--orange-red-deep)', soft: 'var(--chartreuse-soft)', name: 'chartreuse' },
];

export const TAPE_COLORS = ['var(--chartreuse)', 'var(--pink)', 'var(--sky)', 'var(--lemon)', 'var(--mango)', 'var(--green)'];

export function Button({
  variant = 'primary',
  size = 'md',
  icon = false,
  className = '',
  type = 'button',
  disabled,
  ...props
}) {
  const classes = [
    'btn',
    `btn-${variant}`,
    size === 'sm' ? 'btn-sm' : '',
    icon ? 'btn-icon' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <motion.button
      type={type}
      disabled={disabled}
      className={classes}
      whileHover={disabled ? undefined : { x: -2, y: -2 }}
      whileTap={disabled ? undefined : { x: 2, y: 2, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30, mass: 0.6 }}
      {...props}
    />
  );
}

export function Field({ label, hint, htmlFor, children }) {
  return (
    <div className="field">
      {label && (
        <label className="field-label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export function Input({ className = '', ...props }) {
  return <input className={`input ${className}`.trim()} {...props} />;
}

export function Textarea({ className = '', ...props }) {
  return <textarea className={`textarea ${className}`.trim()} {...props} />;
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={`select ${className}`.trim()} {...props}>
      {children}
    </select>
  );
}

export function Card({ interactive = false, padded = false, className = '', children, ...props }) {
  const classes = ['card', interactive ? 'card-interactive' : '', padded ? 'card-pad' : '', className]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
}

export function Badge({ tone = 'lemon', className = '', children }) {
  return <span className={`badge badge-${tone} ${className}`.trim()}>{children}</span>;
}

export function WashiTape({ color = 'var(--chartreuse)', rotate = -3, style = {} }) {
  return (
    <span
      className="washi-tape"
      aria-hidden="true"
      style={{
        background: color,
        transform: `translateX(-50%) rotate(${rotate}deg)`,
        ...style,
      }}
    />
  );
}

// Subtle GPU scroll-linked parallax drift for decorative stickers & hero shapes
export function ParallaxFloat({ children, offset = 26, className = '', style = {} }) {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 500], [0, offset]);
  const rotate = useTransform(scrollY, [0, 500], [0, offset > 0 ? 12 : -10]);
  return (
    <motion.div className={className} style={{ y, rotate, ...style }} aria-hidden="true">
      {children}
    </motion.div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <motion.header
      className="page-header"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <div>
        {eyebrow && <div className="page-eyebrow">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </motion.header>
  );
}

export function ScrollReveal({ children, delay = 0, className = '', style = {} }) {
  return (
    <motion.div
      className={className}
      style={{ willChange: 'transform, opacity', ...style }}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.34, delay, ease: EASE_FLUTTER }}
    >
      {children}
    </motion.div>
  );
}

export function CountUp({ value }) {
  const num = Number(value);
  const [display, setDisplay] = useState(Number.isFinite(num) ? 0 : value);

  useEffect(() => {
    if (!Number.isFinite(num)) {
      setDisplay(value);
      return;
    }
    if (num === 0) {
      setDisplay(0);
      return;
    }
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.reducedMotion === 'true';
    if (reduced) {
      setDisplay(num);
      return;
    }
    let rafId;
    const duration = 560;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(num * eased));
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [num, value]);

  return <>{display}</>;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <motion.div
      className="empty-state"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={SPRING_GENTLE}
    >
      {Icon && (
        <div className="empty-icon" aria-hidden="true">
          <Icon size={28} strokeWidth={2.2} />
        </div>
      )}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </motion.div>
  );
}

export function Skeleton({ height = 18, width = '100%', style = {} }) {
  return <div className="skeleton" style={{ height, width, ...style }} aria-hidden="true" />;
}

export function FilterTabs({ options, value, onChange, layoutGroup = 'filter-tabs' }) {
  const pillColors = ['var(--lemon)', 'var(--sky)', 'var(--green)', 'var(--mango)', 'var(--pink)', 'var(--chartreuse)'];
  return (
    <div className="filter-tabs" role="tablist">
      {options.map((opt, idx) => {
        const active = value === opt.value;
        const fill = opt.color || pillColors[idx % pillColors.length];
        return (
          <motion.button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            className="filter-tab"
            whileTap={{ scale: 0.95 }}
            onClick={() => onChange(opt.value)}
          >
            {active && (
              <motion.span
                layoutId={layoutGroup}
                className="filter-tab-pill"
                style={{ background: fill }}
                transition={SPRING_SNAPPY}
              />
            )}
            <span className="filter-tab-label">{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function Avatar({ src, name, size = 40 }) {
  const resolved = resolveMediaUrl(src);
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}>
      {resolved ? <img src={resolved} alt={name || 'Avatar'} /> : getInitials(name)}
    </span>
  );
}

export function Modal({ open, onClose, title, subtitle, size = 'md', children, footer }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const sizeClass = size === 'xl' ? ' modal-xl' : size === 'lg' ? ' modal-lg' : '';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className={`modal-panel${sizeClass}`}
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={SPRING_SNAPPY}
          >
            <div className="modal-header">
              <div>
                <h2 className="modal-title" id={titleId}>
                  {title}
                </h2>
                {subtitle && (
                  <p style={{ margin: '5px 0 0', fontSize: '0.96rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                    {subtitle}
                  </p>
                )}
              </div>
              <Button variant="secondary" icon onClick={onClose} aria-label="Close modal">
                <X size={20} />
              </Button>
            </div>
            <div>{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = 'Delete', busy = false }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Please wait...' : confirmLabel}
          </Button>
        </>
      }
    >
      <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '1.02rem', fontWeight: 500 }}>{description}</p>
    </Modal>
  );
}

export function ImageUpload({ value, onChange, token, onError, label = 'Photo' }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const preview = resolveMediaUrl(value);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const data = await uploadImage(file, token);
      onChange(data.url);
    } catch (err) {
      onError?.(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <Field label={label}>
      <div className="upload-drop">
        <div className="upload-thumb">
          {preview ? <img src={preview} alt="Preview" /> : <ImagePlus size={26} strokeWidth={2} />}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFile}
              style={{ display: 'none' }}
            />
            <Button variant="sky" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
              <Upload size={15} />
              {uploading ? 'Uploading...' : 'Upload photo'}
            </Button>
            {value && (
              <Button variant="ghost" size="sm" onClick={() => onChange('')}>
                <Trash2 size={15} />
                Remove
              </Button>
            )}
          </div>
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Or paste an image URL"
            style={{ height: 38, fontSize: '0.92rem' }}
          />
        </div>
      </div>
    </Field>
  );
}

export function ToastContainer({ toasts }) {
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className={`toast-item${t.tone === 'error' ? ' toast-error' : ''}`}
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.92 }}
            transition={SPRING_SNAPPY}
          >
            <span>{t.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
