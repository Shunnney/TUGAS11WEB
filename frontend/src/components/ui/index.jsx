import { useEffect, useId, useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { resolveMediaUrl, uploadImage } from '../../api';
import { getInitials } from '../../utils/dates';

export function Button({ variant = 'primary', size = 'md', icon = false, className = '', type = 'button', ...props }) {
  const classes = [
    'btn',
    `btn-${variant}`,
    size === 'sm' ? 'btn-sm' : '',
    icon ? 'btn-icon' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return <button type={type} className={classes} {...props} />;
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

export function Badge({ tone = 'rose', className = '', children }) {
  return <span className={`badge badge-${tone} ${className}`.trim()}>{children}</span>;
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <div className="page-eyebrow">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && (
        <div className="empty-icon" aria-hidden="true">
          <Icon size={26} strokeWidth={1.8} />
        </div>
      )}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ height = 18, width = '100%', style = {} }) {
  return <div className="skeleton" style={{ height, width, ...style }} aria-hidden="true" />;
}

export function FilterTabs({ options, value, onChange }) {
  return (
    <div className="filter-tabs" role="tablist">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="tab"
          aria-selected={value === opt.value}
          className={`filter-tab${value === opt.value ? ' active' : ''}`}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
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

  if (!open) return null;

  const sizeClass = size === 'xl' ? ' modal-xl' : size === 'lg' ? ' modal-lg' : '';

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`modal-panel${sizeClass}`}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title" id={titleId}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ margin: '5px 0 0', fontSize: '0.94rem', color: 'var(--text-secondary)' }}>{subtitle}</p>
            )}
          </div>
          <Button variant="ghost" icon onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </Button>
        </div>
        <div>{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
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
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1rem' }}>{description}</p>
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
      <div className="upload-box">
        <div className="upload-drop">
          <div className="upload-thumb">
            {preview ? <img src={preview} alt="Preview" /> : <ImagePlus size={24} strokeWidth={1.7} />}
          </div>
          <div className="upload-controls">
            <div className="upload-actions">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFile}
                style={{ display: 'none' }}
              />
              <Button variant="soft" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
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
              style={{ height: 38, fontSize: '0.9rem' }}
            />
          </div>
        </div>
      </div>
    </Field>
  );
}

export function ToastContainer({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item${t.tone === 'error' ? ' toast-error' : ''}`}>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
