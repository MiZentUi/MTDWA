import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { request } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import PropertyCard from '../components/PropertyCard.jsx';
import { Badge, Button, Spinner } from '../components/ui.jsx';
import { formatNumber, formatDate, resolveTimeZone } from '../utils/time.js';

function HomePage() {
  const { user, isAuthenticated, isStaff } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const timeZone = resolveTimeZone(user);

  useEffect(() => {
    let active = true;
    Promise.all([
      request('/properties?featured=true&limit=6&sort=-createdAt'),
      request('/properties?limit=1'),
    ])
      .then(([featuredResponse, allResponse]) => {
        if (!active) return;
        setFeatured(featuredResponse.items || []);
        setTotal(allResponse.total || 0);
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
  }, []);

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__copy">
            <span className="eyebrow">Агентство недвижимости · с 2012 года</span>
            <h1>
              Недвижимость, которую <span>хочется</span> выбрать
            </h1>
            <p>
              Подбираем квартиры, дома и коммерческие помещения. Прозрачные сделки, проверенные документы и
              AI-консультант по каждому объекту прямо на сайте.
            </p>
            <div className="hero__actions">
              <Link className="btn btn--primary" to="/catalog">
                Открыть каталог
              </Link>
              {isAuthenticated ? (
                <Link className="btn btn--secondary" to="/dashboard">
                  {isStaff ? 'Панель сотрудника' : 'Мои сделки'}
                </Link>
              ) : (
                <Link className="btn btn--secondary" to="/register">
                  Создать аккаунт
                </Link>
              )}
            </div>
            <div className="hero__stats">
              <div>
                <strong>{formatNumber(total || 12)}</strong>
                <span>объектов в базе</span>
              </div>
              <div>
                <strong>7</strong>
                <span>городов</span>
              </div>
              <div>
                <strong>AI</strong>
                <span>оценка и описания</span>
              </div>
              <div>
                <strong>{timeZone}</strong>
                <span>ваш часовой пояс</span>
              </div>
            </div>
          </div>
          <div className="hero__collage" aria-hidden="true">
            <img src="/properties/p1.jpg" alt="" className="hero__photo hero__photo--large" />
            <img src="/properties/p13.jpg" alt="" className="hero__photo hero__photo--top" />
            <img src="/properties/p2.jpg" alt="" className="hero__photo hero__photo--bottom" />
            <div className="hero__note">
              <Badge tone="success">Проверенные объекты</Badge>
              <small>{formatDate(new Date(), timeZone, { dateStyle: 'long', timeStyle: 'short' })}</small>
            </div>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Избранные предложения</span>
            <h2>Сейчас в каталоге</h2>
          </div>
          <Link className="text-link" to="/catalog">
            Все объекты →
          </Link>
        </div>
        {error ? <div className="alert alert--danger">{error}</div> : null}
        {loading ? (
          <Spinner label="Загружаем подборку…" />
        ) : (
          <div className="property-grid">
            {featured.map((property) => (
              <PropertyCard key={property._id} property={property} />
            ))}
          </div>
        )}
      </section>

      <section className="container section advantages">
        <article className="feature-card">
          <span className="feature-card__icon">01</span>
          <h3>Проверка документов</h3>
          <p>Юрист проверяет историю объекта и комплект документов до подписания сделки.</p>
        </article>
        <article className="feature-card">
          <span className="feature-card__icon">02</span>
          <h3>Прозрачная комиссия</h3>
          <p>Стоимость услуг фиксируется заранее и рассчитывается в карточке сделки.</p>
        </article>
        <article className="feature-card">
          <span className="feature-card__icon">03</span>
          <h3>AI-помощник</h3>
          <p>Отвечает на вопросы по параметрам и фотографиям выбранного объекта, помогая быстрее принять решение.</p>
        </article>
      </section>

      <section className="container section ai-banner">
        <div>
          <span className="eyebrow">AI внутри</span>
          <h2>Спросите AI об объекте</h2>
          <p>
            Откройте карточку объекта и задайте вопрос — AI учтёт характеристики и фотографии и ответит по существу.
          </p>
        </div>
        <Link className="btn btn--primary" to="/catalog">
          Выбрать объект
        </Link>
      </section>
    </div>
  );
}

export default HomePage;
