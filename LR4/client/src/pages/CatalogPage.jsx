import React, { useCallback, useEffect, useState } from 'react';
import { request } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import PropertyCard from '../components/PropertyCard.jsx';
import { Button, EmptyState, Spinner } from '../components/ui.jsx';
import { DEAL_KIND_LABELS, TIMEZONES, TYPE_LABELS } from '../constants.js';
import { resolveTimeZone } from '../utils/time.js';

function CatalogPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [type, setType] = useState('');
  const [dealKind, setDealKind] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [meta, setMeta] = useState({ cities: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const timeZone = resolveTimeZone(user) || TIMEZONES[0].value;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '9', sort });
      if (submittedQuery) params.set('q', submittedQuery);
      if (type) params.set('type', type);
      if (dealKind) params.set('dealKind', dealKind);
      if (city) params.set('city', city);
      const response = await request(`/properties?${params.toString()}`);
      setData(response);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [page, sort, submittedQuery, type, dealKind, city]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    request('/properties/meta')
      .then((response) => setMeta(response))
      .catch(() => setMeta({ cities: [] }));
  }, []);

  const onSearchSubmit = (event) => {
    event.preventDefault();
    setPage(1);
    setSubmittedQuery(query.trim());
  };

  const resetFilters = () => {
    setQuery('');
    setSubmittedQuery('');
    setType('');
    setDealKind('');
    setCity('');
    setSort('-createdAt');
    setPage(1);
  };

  const changeFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  return (
    <div className="container section catalog">
      <header className="page-header">
        <div>
          <span className="eyebrow">Каталог · поиск и сортировка</span>
          <h1>Объекты недвижимости</h1>
          <p>
            Найдено: <strong>{data.total || 0}</strong>. Даты обновления показаны в вашем часовом поясе{' '}
            <strong>{timeZone}</strong>.
          </p>
        </div>
      </header>

      <form className={`catalog__search ${searchFocused ? 'is-focused' : ''}`} onSubmit={onSearchSubmit}>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setQuery('');
          }}
          placeholder="Город, адрес или ключевое слово…"
          aria-label="Поиск объектов"
        />
        <Button type="submit">Найти</Button>
      </form>

      <div className="catalog__filters">
        <label>
          <span>Тип</span>
          <select value={type} onChange={changeFilter(setType)}>
            <option value="">Любой</option>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Сделка</span>
          <select value={dealKind} onChange={changeFilter(setDealKind)}>
            <option value="">Любая</option>
            {Object.entries(DEAL_KIND_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Город</span>
          <select value={city} onChange={changeFilter(setCity)}>
            <option value="">Все города</option>
            {(meta.cities || []).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Сортировка</span>
          <select value={sort} onChange={changeFilter(setSort)}>
            <option value="-createdAt">Сначала новые</option>
            <option value="price">Цена ↑</option>
            <option value="-price">Цена ↓</option>
            <option value="areaSqm">Площадь ↑</option>
            <option value="-areaSqm">Площадь ↓</option>
            <option value="title">По названию</option>
          </select>
        </label>
        <Button variant="ghost" onClick={resetFilters}>
          Сбросить
        </Button>
      </div>

      {error ? <div className="alert alert--danger">{error}</div> : null}

      {loading ? (
        <Spinner label="Ищем объекты…" />
      ) : data.items.length === 0 ? (
        <EmptyState
          title="Ничего не найдено"
          text="Попробуйте изменить поисковый запрос или сбросить фильтры."
          action={<Button onClick={resetFilters}>Сбросить фильтры</Button>}
        />
      ) : (
        <>
          <div className="property-grid">
            {data.items.map((property) => (
              <PropertyCard key={property._id} property={property} />
            ))}
          </div>
          {data.pages > 1 ? (
            <nav className="pagination" aria-label="Страницы каталога">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
                ← Назад
              </Button>
              <span>
                Страница {data.page} из {data.pages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= data.pages}
                onClick={() => setPage((value) => value + 1)}
              >
                Вперёд →
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}

export default CatalogPage;
