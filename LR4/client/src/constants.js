export const TIMEZONES = [
  { value: 'Europe/Minsk', label: 'Минск (UTC+3)' },
  { value: 'Europe/Moscow', label: 'Москва (UTC+3)' },
  { value: 'Europe/Kaliningrad', label: 'Калининград (UTC+2)' },
  { value: 'Europe/Berlin', label: 'Берлин (UTC+1/2)' },
  { value: 'Europe/Warsaw', label: 'Варшава (UTC+1/2)' },
  { value: 'Europe/London', label: 'Лондон (UTC+0/1)' },
  { value: 'Europe/Paris', label: 'Париж (UTC+1/2)' },
  { value: 'Europe/Istanbul', label: 'Стамбул (UTC+3)' },
  { value: 'Asia/Almaty', label: 'Алматы (UTC+5)' },
  { value: 'Asia/Tbilisi', label: 'Тбилиси (UTC+4)' },
  { value: 'Asia/Dubai', label: 'Дубай (UTC+4)' },
  { value: 'Asia/Tokyo', label: 'Токио (UTC+9)' },
  { value: 'America/New_York', label: 'Нью-Йорк (UTC-5/4)' },
  { value: 'America/Los_Angeles', label: 'Лос-Анджелес (UTC-8/7)' },
  { value: 'UTC', label: 'UTC' },
];

export const TYPE_LABELS = {
  apartment: 'Квартира',
  house: 'Дом',
  office: 'Офис',
  commercial: 'Коммерция',
};

export const DEAL_KIND_LABELS = {
  sale: 'Продажа',
  rent: 'Аренда',
};

export const PROPERTY_STATUS_LABELS = {
  available: 'Доступен',
  reserved: 'Забронирован',
  sold: 'Продан',
  rented: 'Сдан',
};

export const DEAL_STATUS_LABELS = {
  new: 'Новая',
  documents: 'Документы',
  signed: 'Подписана',
  registered: 'Зарегистрирована',
  closed: 'Закрыта',
  cancelled: 'Отменена',
};

export const DOCUMENT_TYPE_LABELS = {
  contract: 'Договор',
  act: 'Акт',
  passport: 'Паспорт',
  other: 'Другое',
};

export const DOCUMENT_STATUS_LABELS = {
  pending: 'На проверке',
  verified: 'Проверен',
  rejected: 'Отклонён',
};

export const VIEWING_STATUS_LABELS = {
  requested: 'Запрошен',
  confirmed: 'Подтверждён',
  cancelled: 'Отменён',
};

export const ROLE_LABELS = {
  admin: 'Администратор',
  agent: 'Агент',
  client: 'Клиент',
};

export function statusTone(status) {
  if (['available', 'closed', 'verified', 'confirmed', 'registered'].includes(status)) return 'success';
  if (['reserved', 'documents', 'signed', 'pending', 'requested', 'new'].includes(status)) return 'warning';
  if (['sold', 'rented', 'cancelled', 'rejected'].includes(status)) return 'danger';
  return 'neutral';
}
