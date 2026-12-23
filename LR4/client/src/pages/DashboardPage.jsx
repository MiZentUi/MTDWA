import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import DealManager from '../components/DealManager.jsx';
import PaymentsPanel from '../components/PaymentsPanel.jsx';
import ProfilePanel from '../components/ProfilePanel.jsx';
import PropertyAdmin from '../components/PropertyAdmin.jsx';
import ViewingsPanel from '../components/ViewingsPanel.jsx';
import { Badge, TimeCell } from '../components/ui.jsx';
import { ROLE_LABELS } from '../constants.js';
import { formatDate, resolveTimeZone } from '../utils/time.js';

function DashboardPage() {
  const { user, isStaff } = useAuth();
  const [tab, setTab] = useState('deals');
  const [now, setNow] = useState(new Date());
  const timeZone = resolveTimeZone(user);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isStaff && tab === 'properties') setTab('deals');
  }, [isStaff, tab]);

  const tabs = [
    { id: 'deals', label: 'Сделки' },
    { id: 'properties', label: 'Объекты', staffOnly: true },
    { id: 'payments', label: 'Платежи' },
    { id: 'viewings', label: 'Просмотры' },
    { id: 'profile', label: 'Профиль' },
  ].filter((item) => !item.staffOnly || isStaff);

  return (
    <div className="container section dashboard">
      <header className="dashboard__header">
        <div>
          <span className="eyebrow">Личный кабинет</span>
          <h1>Здравствуйте, {user.name}</h1>
          <p>
            <Badge tone={isStaff ? 'warning' : 'success'}>{ROLE_LABELS[user.role]}</Badge>{' '}
            Текущее время: {formatDate(now, timeZone, { dateStyle: 'full', timeStyle: 'medium' })} ({timeZone})
          </p>
        </div>
        <div className="dashboard__meta">
          <span>Учётная запись с</span>
          <TimeCell value={user.createdAt} />
        </div>
      </header>

      <nav className="tabs" aria-label="Разделы кабинета">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`tab ${tab === item.id ? 'is-active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="dashboard__content">
        {tab === 'deals' ? <DealManager user={user} /> : null}
        {tab === 'properties' && isStaff ? <PropertyAdmin user={user} /> : null}
        {tab === 'payments' ? <PaymentsPanel user={user} /> : null}
        {tab === 'viewings' ? <ViewingsPanel /> : null}
        {tab === 'profile' ? <ProfilePanel /> : null}
      </div>

      <p className="dashboard__footer">
        Нужен API? Откройте <Link className="text-link" to="/api/docs" reloadDocument>Swagger UI</Link> или{' '}
        <a className="text-link" href="/api/openapi.json" target="_blank" rel="noreferrer">OpenAPI JSON</a>.
      </p>
    </div>
  );
}

export default DashboardPage;
