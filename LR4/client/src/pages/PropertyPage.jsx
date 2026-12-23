import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { request } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import PropertyCard from '../components/PropertyCard.jsx';
import PropertyAssistant from '../components/PropertyAssistant.jsx';
import PropertyGallery from '../components/PropertyGallery.jsx';
import VirtualTour from '../components/VirtualTour.jsx';
import { Badge, Button, Field, Spinner, StatusBadge, TimeCell, Toast } from '../components/ui.jsx';
import {
  DEAL_KIND_LABELS,
  PROPERTY_STATUS_LABELS,
  TYPE_LABELS,
  statusTone,
} from '../constants.js';
import { formatMoney, formatNumber, localInputToIso, resolveTimeZone } from '../utils/time.js';

function PropertyPage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [item, setItem] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState({ scheduledAt: '', note: '' });
  const [viewingBusy, setViewingBusy] = useState(false);
  const [viewingError, setViewingError] = useState('');
  const [message, setMessage] = useState('');
  const timeZone = resolveTimeZone(user);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    request(`/properties/${id}`)
      .then((response) => {
        if (!active) return;
        setItem(response.item);
        return request(`/properties?type=${response.item.type}&limit=4&sort=-createdAt`).then((similarResponse) => {
          if (!active) return;
          setSimilar((similarResponse.items || []).filter((property) => property._id !== response.item._id).slice(0, 3));
        });
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const onViewingSchedule = async (event) => {
    event.preventDefault();
    setViewingError('');
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    if (!viewing.scheduledAt) {
      setViewingError('Укажите дату и время просмотра');
      return;
    }
    setViewingBusy(true);
    try {
      await request('/viewings', {
        method: 'POST',
        body: {
          propertyId: item._id,
          scheduledAt: localInputToIso(viewing.scheduledAt),
          note: viewing.note,
        },
      });
      setViewing({ scheduledAt: '', note: '' });
      setMessage('Заявка на просмотр отправлена. Агент свяжется с вами.');
    } catch (scheduleError) {
      setViewingError(scheduleError.message);
    } finally {
      setViewingBusy(false);
    }
  };

  const handleCreateDeal = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setViewingBusy(true);
    setViewingError('');
    try {
      const response = await request('/deals', { method: 'POST', body: { propertyId: item._id } });
      setMessage(`Сделка создана: ${response.item._id.slice(-6)}. Открываем кабинет…`);
      setTimeout(() => navigate('/dashboard'), 900);
    } catch (dealError) {
      setViewingError(dealError.message);
    } finally {
      setViewingBusy(false);
    }
  };

  if (loading) return <div className="container section"><Spinner label="Загружаем объект…" /></div>;
  if (error) {
    return (
      <div className="container section">
        <div className="alert alert--danger">{error}</div>
        <Link className="text-link" to="/catalog">← Вернуться в каталог</Link>
      </div>
    );
  }
  if (!item) return null;

  const closed = ['sold', 'rented'].includes(item.status);

  return (
    <div className="container section property-page">
      <nav className="breadcrumbs" aria-label="Хлебные крошки">
        <Link to="/">Главная</Link>
        <span>/</span>
        <Link to="/catalog">Каталог</Link>
        <span>/</span>
        <span>{item.title}</span>
      </nav>

      <header className="property-page__header">
        <div>
          <div className="property-page__badges">
            <StatusBadge status={item.status} labels={PROPERTY_STATUS_LABELS} tone={statusTone(item.status)} />
            <Badge tone="warning">{DEAL_KIND_LABELS[item.dealKind]}</Badge>
            <Badge tone="neutral">{TYPE_LABELS[item.type]}</Badge>
          </div>
          <h1>{item.title}</h1>
          <p>{item.city}, {item.address}</p>
        </div>
        <div className="property-page__price">
          <strong>{formatMoney(item.price)}</strong>
          <span>{formatMoney(item.pricePerSqm)} / м²</span>
        </div>
      </header>

      <div className="property-page__layout">
        <div className="property-page__main">
          <PropertyGallery images={item.imageUrls} title={item.title} />

          <section className="panel property-description">
            <h2>Об объекте</h2>
            <p>{item.description}</p>
            <dl className="facts-grid">
              <div><dt>Комнат</dt><dd>{item.rooms}</dd></div>
              <div><dt>Площадь</dt><dd>{formatNumber(item.areaSqm)} м²</dd></div>
              <div><dt>Этаж</dt><dd>{item.floor} / {item.totalFloors}</dd></div>
              <div><dt>Год</dt><dd>{item.yearBuilt}</dd></div>
              <div><dt>Просмотры</dt><dd>{formatNumber(item.views)}</dd></div>
            </dl>
            <h3>Особенности</h3>
            <div className="chips">
              {(item.amenities || []).map((amenity) => (
                <span className="chip" key={amenity}>{amenity}</span>
              ))}
            </div>
          </section>

          <VirtualTour property={item} images={item.imageUrls} />

          <section className="panel property-dates">
            <h3>Служебная информация</h3>
            <p>
              <strong>Добавлен:</strong> <TimeCell value={item.createdAt} />
            </p>
            <p>
              <strong>Обновлён:</strong> <TimeCell value={item.updatedAt} />
            </p>
            <p className="muted">Ваш часовой пояс: {timeZone}</p>
          </section>

          <PropertyAssistant property={item} />
        </div>

        <aside className="property-page__aside">
          <section className="panel contact-card">
            <span className="eyebrow">Ваш агент</span>
            <h3>{item.agent?.name || 'Сотрудник Realty'}</h3>
            <p>{item.agent?.email || 'agent@realty.local'}</p>
            <div className="contact-card__owner">
              <small>Владелец</small>
              <strong>{item.ownerName || 'Не указан'}</strong>
              <span>{item.ownerPhone || 'Телефон скрыт'}</span>
            </div>
            <Button onClick={handleCreateDeal} disabled={!isAuthenticated || viewingBusy || closed}>
              {closed ? 'Объект уже продан/сдан' : 'Оформить сделку'}
            </Button>
            {!isAuthenticated ? (
              <div className="login-required">
                <p>Войдите, чтобы оформить сделку и записаться на просмотр.</p>
                <Link className="text-link" to="/login" state={{ from: location.pathname }}>
                  Войти в аккаунт →
                </Link>
              </div>
            ) : null}
          </section>

          <form className="panel viewing-form" onSubmit={onViewingSchedule}>
            <span className="eyebrow">onViewingSchedule</span>
            <h3>Записаться на просмотр</h3>
            <Field label="Дата и время" required>
              <input
                type="datetime-local"
                value={viewing.scheduledAt}
                min={new Date(Date.now() + 3600000).toISOString().slice(0, 16)}
                onChange={(event) => setViewing((current) => ({ ...current, scheduledAt: event.target.value }))}
                disabled={!isAuthenticated}
                required
              />
            </Field>
            <Field label="Комментарий">
              <textarea
                rows="3"
                value={viewing.note}
                onChange={(event) => setViewing((current) => ({ ...current, note: event.target.value }))}
                placeholder={isAuthenticated ? 'Что важно показать?' : 'Доступно после входа'}
                disabled={!isAuthenticated}
              />
            </Field>
            {viewingError ? <div className="alert alert--danger">{viewingError}</div> : null}
            <Button type="submit" disabled={!isAuthenticated || viewingBusy}>
              {viewingBusy ? 'Отправляем…' : isAuthenticated ? 'Отправить заявку' : 'Войдите, чтобы отправить'}
            </Button>
          </form>
        </aside>
      </div>

      {similar.length ? (
        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Похожие предложения</span>
              <h2>Ещё объекты</h2>
            </div>
            <Link className="text-link" to="/catalog">Весь каталог →</Link>
          </div>
          <div className="property-grid">
            {similar.map((property) => (
              <PropertyCard key={property._id} property={property} compact />
            ))}
          </div>
        </section>
      ) : null}

      <Toast message={message} tone="success" onClose={() => setMessage('')} />
    </div>
  );
}

export default PropertyPage;
