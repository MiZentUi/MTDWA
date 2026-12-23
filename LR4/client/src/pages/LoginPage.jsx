import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { request } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { Button, Field } from '../components/ui.jsx';

function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [providers, setProviders] = useState({ google: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    request('/auth/providers')
      .then((response) => setProviders(response))
      .catch(() => setProviders({ google: false }));

    if (window.location.hash) {
      const params = new URLSearchParams(window.location.hash.slice(1));
      if (params.get('error')) setError(decodeURIComponent(params.get('error')));
      window.history.replaceState(null, '', window.location.pathname);
    }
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
      await login(form.email, form.password);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (role) => {
    const accounts = {
      client: ['client@realty.local', 'Client12345!'],
      agent: ['agent@realty.local', 'Agent12345!'],
      admin: ['admin@realty.local', 'Admin12345!'],
    };
    const [email, password] = accounts[role];
    setForm({ email, password });
    setError('');
  };

  return (
    <div className="container section auth">
      <div className="auth__panel">
        <span className="eyebrow">Вход в аккаунт</span>
        <h1>С возвращением</h1>
        <p className="muted">Войдите, чтобы оформлять сделки, загружать документы и пользоваться AI-консультантом.</p>

        {isAuthenticated ? (
          <div className="alert alert--info">
            Вы уже вошли. <Link to="/dashboard">Перейти в кабинет</Link>
          </div>
        ) : null}

        <form onSubmit={handleSubmit}>
          <Field label="Email" required>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
          </Field>
          <Field label="Пароль" required>
            <div className="password-input">
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={onChange}
                autoComplete="current-password"
                minLength="8"
                required
              />
              <button type="button" onClick={() => setShowPassword((value) => !value)}>
                {showPassword ? 'Скрыть' : 'Показать'}
              </button>
            </div>
          </Field>

          {error ? <div className="alert alert--danger">{error}</div> : null}

          <Button type="submit" disabled={busy} className="btn--wide">
            {busy ? 'Входим…' : 'Войти'}
          </Button>
        </form>

        {providers.google ? (
          <a className="btn btn--secondary btn--wide" href="/api/auth/google">
            Войти через Google
          </a>
        ) : (
          <p className="muted small">
            Вход через Google включается переменными GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET.
          </p>
        )}

        <p className="auth__switch">
          Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
        </p>

        <div className="demo-accounts">
          <strong>Демо-доступ:</strong>
          <button type="button" onClick={() => fillDemo('client')}>клиент</button>
          <button type="button" onClick={() => fillDemo('agent')}>агент</button>
          <button type="button" onClick={() => fillDemo('admin')}>админ</button>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
