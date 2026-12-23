import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { request } from '../api.js';
import { DEAL_KIND_LABELS, PROPERTY_STATUS_LABELS, TYPE_LABELS, statusTone } from '../constants.js';
import { Button, EmptyState, Field, Spinner, StatusBadge, TimeCell, Toast } from './ui.jsx';
import { formatMoney, formatNumber } from '../utils/time.js';

const EMPTY_FORM = {
  title: '',
  type: 'apartment',
  dealKind: 'sale',
  status: 'available',
  city: 'Минск',
  address: '',
  description: '',
  rooms: 2,
  areaSqm: 60,
  price: 150000,
  floor: 3,
  totalFloors: 9,
  yearBuilt: 2015,
  ownerName: '',
  ownerPhone: '',
  amenities: 'Балкон, Интернет',
  imageUrls: '/properties/p1.jpg, /properties/p2.jpg, /properties/p3.jpg',
  featured: false,
};

function propertyToForm(property) {
  return {
    title: property.title,
    type: property.type,
    dealKind: property.dealKind,
    status: property.status,
    city: property.city,
    address: property.address,
    description: property.description,
    rooms: property.rooms,
    areaSqm: property.areaSqm,
    price: property.price,
    floor: property.floor,
    totalFloors: property.totalFloors,
    yearBuilt: property.yearBuilt,
    ownerName: property.ownerName || '',
    ownerPhone: property.ownerPhone || '',
    amenities: (property.amenities || []).join(', '),
    imageUrls: (property.imageUrls || []).join(', '),
    featured: Boolean(property.featured),
  };
}

function PropertyAdmin({ user = null, onChanged = null }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('-updatedAt');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState('');
  const [descriptionFocused, setDescriptionFocused] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await request('/properties?limit=100&sort=-updatedAt');
      setItems(response.items || []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visibleItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = term
      ? items.filter((item) =>
          [item.title, item.city, item.address, item.ownerName].join(' ').toLowerCase().includes(term)
        )
      : items;
    const factor = sort.startsWith('-') ? -1 : 1;
    const field = sort.replace(/^-/, '');
    return [...filtered].sort((a, b) => {
      const left = a[field] ?? '';
      const right = b[field] ?? '';
      if (left === right) return 0;
      return left > right ? factor : -factor;
    });
  }, [items, search, sort]);

  const onChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    if (fieldErrors[name]) setFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const payload = () => ({
    ...form,
    rooms: Number(form.rooms),
    areaSqm: Number(form.areaSqm),
    price: Number(form.price),
    floor: Number(form.floor),
    totalFloors: Number(form.totalFloors),
    yearBuilt: Number(form.yearBuilt),
    featured: Boolean(form.featured),
    amenities: form.amenities
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    imageUrls: form.imageUrls
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setFieldErrors({});
    setMessage('');
    try {
      const body = payload();
      const response = editingId
        ? await request(`/properties/${editingId}`, { method: 'PUT', body })
        : await request('/properties', { method: 'POST', body });
      setMessage(editingId ? 'Объект обновлён' : 'Объект создан');
      setEditingId('');
      setForm(EMPTY_FORM);
      await load();
      if (onChanged) onChanged(response.item);
    } catch (saveError) {
      setError(saveError.message);
      setFieldErrors(saveError.fields || {});
    } finally {
      setBusy(false);
    }
  };

  const handleEdit = (property) => {
    setEditingId(property._id);
    setForm(propertyToForm(property));
    setError('');
    setMessage('');
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  const handleDelete = async (property) => {
    if (!window.confirm(`Удалить объект «${property.title}»?`)) return;
    setError('');
    try {
      await request(`/properties/${property._id}`, { method: 'DELETE' });
      setMessage('Объект удалён');
      if (editingId === property._id) {
        setEditingId('');
        setForm(EMPTY_FORM);
      }
      await load();
      if (onChanged) onChanged();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const handleCancel = () => {
    setEditingId('');
    setForm(EMPTY_FORM);
    setError('');
    setFieldErrors({});
  };

  const handleAiDescription = async () => {
    setAiBusy(true);
    setError('');
    try {
      const data = await request('/ai/describe', { method: 'POST', body: payload() });
      setForm((current) => ({ ...current, description: data.text }));
      setMessage('Описание сгенерировано AI');
    } catch (aiError) {
      setError(aiError.message);
    } finally {
      setAiBusy(false);
    }
  };

  if (loading) return <Spinner label="Загружаем объекты…" />;

  return (
    <section className="property-admin" aria-labelledby="property-admin-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow">CRUD · формы React</span>
          <h2 id="property-admin-title">Управление объектами</h2>
          <p>Создание, редактирование и удаление доступны агенту или администратору.</p>
        </div>
        <Button
          variant="ghost"
          onClick={() => {
            setForm(EMPTY_FORM);
            setEditingId('');
          }}
        >
          + Новый объект
        </Button>
      </div>

      {error ? <div className="alert alert--danger">{error}</div> : null}

      <div className="admin-layout">
        <form className="panel property-form" onSubmit={handleSubmit}>
          <h3>{editingId ? 'Редактирование объекта' : 'Новый объект'}</h3>
          <div className="form-grid form-grid--two">
            <Field label="Название" required error={fieldErrors.title}>
              <input name="title" value={form.title} onChange={onChange} required minLength="5" maxLength="200" />
            </Field>
            <Field label="Город" required error={fieldErrors.city}>
              <input name="city" value={form.city} onChange={onChange} required />
            </Field>
            <Field label="Адрес" required error={fieldErrors.address}>
              <input name="address" value={form.address} onChange={onChange} required />
            </Field>
            <Field label="Тип">
              <select name="type" value={form.type} onChange={onChange}>
                {Object.entries(TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Вид сделки">
              <select name="dealKind" value={form.dealKind} onChange={onChange}>
                {Object.entries(DEAL_KIND_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Статус">
              <select name="status" value={form.status} onChange={onChange}>
                {Object.entries(PROPERTY_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Комнат" error={fieldErrors.rooms}>
              <input name="rooms" type="number" min="1" max="50" value={form.rooms} onChange={onChange} required />
            </Field>
            <Field label="Площадь, м²" error={fieldErrors.areaSqm}>
              <input name="areaSqm" type="number" min="10" max="5000" value={form.areaSqm} onChange={onChange} required />
            </Field>
            <Field label="Цена, BYN" error={fieldErrors.price}>
              <input name="price" type="number" min="1" value={form.price} onChange={onChange} required />
            </Field>
            <Field label="Этаж / всего этажей">
              <div className="inline-inputs">
                <input name="floor" type="number" min="0" value={form.floor} onChange={onChange} />
                <input name="totalFloors" type="number" min="1" value={form.totalFloors} onChange={onChange} />
              </div>
            </Field>
            <Field label="Год постройки">
              <input name="yearBuilt" type="number" min="1800" max={new Date().getFullYear() + 2} value={form.yearBuilt} onChange={onChange} />
            </Field>
            <Field label="Владелец">
              <input name="ownerName" value={form.ownerName} onChange={onChange} />
            </Field>
            <Field label="Телефон владельца">
              <input name="ownerPhone" value={form.ownerPhone} onChange={onChange} placeholder="+375 (29) 123-45-67" />
            </Field>
            <Field label="Удобства" hint="Через запятую">
              <input name="amenities" value={form.amenities} onChange={onChange} />
            </Field>
            <Field label="Изображения" hint="Пути через запятую или с новой строки" className="field--wide">
              <textarea name="imageUrls" rows="2" value={form.imageUrls} onChange={onChange} />
            </Field>
            <Field
              label="Описание"
              required
              error={fieldErrors.description}
              className="field--wide"
              hint={descriptionFocused ? 'Минимум 20 символов. Можно сгенерировать AI-описанием.' : ''}
            >
              <textarea
                name="description"
                rows="5"
                value={form.description}
                onChange={onChange}
                onFocus={() => setDescriptionFocused(true)}
                onBlur={() => setDescriptionFocused(false)}
                minLength="20"
                required
              />
            </Field>
          </div>

          <label className="checkbox">
            <input name="featured" type="checkbox" checked={form.featured} onChange={onChange} />
            <span>Показывать на главной</span>
          </label>

          <div className="form-actions">
            <Button type="submit" disabled={busy}>
              {busy ? 'Сохраняем…' : editingId ? 'Сохранить изменения' : 'Создать объект'}
            </Button>
            <Button type="button" variant="secondary" onClick={handleAiDescription} disabled={aiBusy}>
              {aiBusy ? 'AI пишет…' : 'AI-описание'}
            </Button>
            {editingId ? (
              <Button type="button" variant="ghost" onClick={handleCancel}>
                Отмена
              </Button>
            ) : null}
          </div>
        </form>

        <div className="panel table-panel">
          <div className="table-toolbar">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Поиск по объектам…"
              aria-label="Поиск по объектам"
            />
            <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Сортировка">
              <option value="-updatedAt">Сначала обновлённые</option>
              <option value="price">Цена ↑</option>
              <option value="-price">Цена ↓</option>
              <option value="areaSqm">Площадь ↑</option>
              <option value="title">Название</option>
            </select>
          </div>

          {visibleItems.length === 0 ? (
            <EmptyState title="Объекты не найдены" />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Объект</th>
                    <th>Цена</th>
                    <th>Статус</th>
                    <th>Обновлён</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {visibleItems.map((property) => (
                    <tr key={property._id}>
                      <td>
                        <strong>{property.title}</strong>
                        <span>
                          {property.city}, {property.address}
                        </span>
                      </td>
                      <td>
                        {formatMoney(property.price)}
                        <span>{formatNumber(property.areaSqm)} м²</span>
                      </td>
                      <td>
                        <StatusBadge status={property.status} labels={PROPERTY_STATUS_LABELS} tone={statusTone(property.status)} />
                      </td>
                      <td>
                        <TimeCell value={property.updatedAt} />
                      </td>
                      <td className="table-actions">
                        <button type="button" className="text-link" onClick={() => handleEdit(property)}>
                          Изменить
                        </button>
                        <button type="button" className="text-link text-link--danger" onClick={() => handleDelete(property)}>
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Toast message={message} tone="success" onClose={() => setMessage('')} />
    </section>
  );
}

export default PropertyAdmin;
