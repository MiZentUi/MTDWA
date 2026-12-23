export function resolveTimeZone(user) {
  if (user?.timezone) return user.timezone;
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch (_error) {
    return 'UTC';
  }
}

export function formatDate(value, timeZone = 'UTC', options = {}) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone,
    ...options,
  }).format(date);
}

export function formatDateOnly(value, timeZone = 'UTC') {
  return formatDate(value, timeZone, { dateStyle: 'medium', timeStyle: undefined });
}

export function formatUtc(value) {
  return `${formatDate(value, 'UTC')} UTC`;
}

export function formatMoney(value) {
  const number = Number(value || 0);
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'BYN',
    maximumFractionDigits: 0,
  }).format(number);
}

export function formatNumber(value) {
  return new Intl.NumberFormat('ru-RU').format(Number(value || 0));
}

export function localInputToIso(value) {
  if (!value) return '';
  return new Date(value).toISOString();
}

export function isoToLocalInput(value) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export function hoursUntil(value) {
  if (!value) return 0;
  return Math.round((new Date(value).getTime() - Date.now()) / 3600000);
}
