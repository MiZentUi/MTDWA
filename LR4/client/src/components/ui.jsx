import React, { useEffect } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { resolveTimeZone, formatDate, formatUtc } from '../utils/time.js';

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) => (
  <button type={type} className={`btn btn--${variant} btn--${size} ${className}`.trim()} {...props}>
    {children}
  </button>
);

export const Badge = ({ children, tone = 'neutral', className = '' }) => (
  <span className={`badge badge--${tone} ${className}`.trim()}>{children}</span>
);

export const StatusBadge = ({ status, labels = {}, tone = 'neutral' }) => (
  <Badge tone={tone}>{labels[status] || status}</Badge>
);

export const Field = ({ label, error, hint, required = false, children, className = '' }) => (
  <label className={`field ${error ? 'field--error' : ''} ${className}`.trim()}>
    <span className="field__label">
      {label}
      {required ? <span className="field__required"> *</span> : null}
    </span>
    {children}
    {hint ? <span className="field__hint">{hint}</span> : null}
    {error ? <span className="field__error">{error}</span> : null}
  </label>
);

export const Spinner = ({ label = 'Загрузка…' }) => (
  <div className="spinner" role="status">
    <span className="spinner__dot" />
    <span className="spinner__dot" />
    <span className="spinner__dot" />
    <span className="spinner__label">{label}</span>
  </div>
);

export const EmptyState = ({ title = 'Пока пусто', text = '', action = null }) => (
  <div className="empty-state">
    <strong>{title}</strong>
    {text ? <p>{text}</p> : null}
    {action}
  </div>
);

export const TimeCell = ({ value, prefix = '' }) => {
  const { user } = useAuth();
  const timeZone = resolveTimeZone(user);
  return (
    <span className="time-cell">
      <span className="time-cell__local">
        {prefix}
        {formatDate(value, timeZone)}
        <small>{timeZone}</small>
      </span>
      <span className="time-cell__utc">{formatUtc(value)}</span>
    </span>
  );
};

export const Toast = ({ message, tone = 'info', onClose, timeout = 4500 }) => {
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, timeout);
    return () => clearTimeout(timer);
  }, [message, timeout, onClose]);

  if (!message) return null;
  return (
    <div className={`toast toast--${tone}`} role="status">
      <span>{message}</span>
      <button type="button" className="toast__close" onClick={onClose} aria-label="Закрыть уведомление">
        ×
      </button>
    </div>
  );
};

export const PageHeader = ({ eyebrow, title, text, actions = null }) => (
  <header className="page-header">
    <div>
      {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
      <h1>{title}</h1>
      {text ? <p>{text}</p> : null}
    </div>
    {actions ? <div className="page-header__actions">{actions}</div> : null}
  </header>
);
