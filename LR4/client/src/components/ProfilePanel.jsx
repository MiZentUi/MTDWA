import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { TIMEZONES, ROLE_LABELS } from '../constants.js';
import { Button, Field, TimeCell, Toast } from './ui.jsx';
import { formatDate, resolveTimeZone } from '../utils/time.js';

function ProfilePanel() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', timezone: user?.timezone || 'Europe/Minsk' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await updateProfile(form);
      setMessage('Профиль обновлён');
    } catch (updateError) {
      setError(updateError.message);
    } finally {
      setBusy(false);
    }
  };

  const timeZone = resolveTimeZone(user);

  return (
    <section className="profile" aria-labelledby="profile-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Часовой пояс пользователя</span>
          <h2 id="profile-title">Профиль</h2>
          <p>Часовой пояс используется для отображения дат во всём интерфейсе.</p>
        </div>
      </div>

      <div className="profile__grid">
        <form className="panel" onSubmit={handleSubmit}>
          <Field label="Имя" required>
            <input name="name" value={form.name} onChange={onChange} minLength="2" required />
          </Field>
          <Field label="Телефон">
            <input name="phone" value={form.phone} onChange={onChange} placeholder="+375 (29) 123-45-67" />
          </Field>
          <Field label="Часовой пояс">
            <select name="timezone" value={form.timezone} onChange={onChange}>
              {TIMEZONES.map((zone) => (
                <option key={zone.value} value={zone.value}>
                  {zone.label}
                </option>
              ))}
            </select>
          </Field>
          {error ? <div className="alert alert--danger">{error}</div> : null}
          <Button type="submit" disabled={busy}>
            {busy ? 'Сохраняем…' : 'Сохранить'}
          </Button>
        </form>

        <div className="panel profile__info">
          <h3>Текущее время</h3>
          <strong className="profile__clock">{formatDate(now, timeZone, { dateStyle: 'full', timeStyle: 'medium' })}</strong>
          <span className="muted">{timeZone}</span>
          <dl>
            <div>
              <dt>Email</dt>
              <dd>{user?.email}</dd>
            </div>
            <div>
              <dt>Роль</dt>
              <dd>{ROLE_LABELS[user?.role] || user?.role}</dd>
            </div>
            <div>
              <dt>Регистрация</dt>
              <dd>
                <TimeCell value={user?.createdAt} />
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <Toast message={message} tone="success" onClose={() => setMessage('')} />
    </section>
  );
}

export default ProfilePanel;
