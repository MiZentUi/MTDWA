import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { Button, Field } from '../components/ui.jsx';
import { TIMEZONES } from '../constants.js';

const initialForm = {
  name: '',
  email: '',
  phone: '',
  timezone: 'Europe/Minsk',
  password: '',
  passwordConfirm: '',
  agree: false,
};

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Минимум 2 символа';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Некорректный email';
    if (form.phone && !/^[+0-9 ()-]{7,20}$/.test(form.phone)) next.phone = 'Формат: +375 (29) 123-45-67';
    if (form.password.length < 8) next.password = 'Минимум 8 символов';
    if (form.password !== form.passwordConfirm) next.passwordConfirm = 'Пароли не совпадают';
    if (!form.agree) next.agree = 'Подтвердите согласие';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;
    setBusy(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        timezone: form.timezone,
        password: form.password,
        passwordConfirm: form.passwordConfirm,
      });
      navigate('/dashboard', { replace: true });
    } catch (registerError) {
      setServerError(registerError.message);
      if (registerError.fields) setErrors(registerError.fields);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container section auth">
      <div className="auth__panel auth__panel--wide">
        <span className="eyebrow">Регистрация клиента</span>
        <h1>Создать аккаунт</h1>
        <p className="muted">Часовой пояс используется для отображения дат и времени в кабинете.</p>

        <form onSubmit={handleSubmit}>
          <div className="form-grid form-grid--two">
            <Field label="Имя" required error={errors.name}>
              <input name="name" value={form.name} onChange={onChange} minLength="2" required />
            </Field>
            <Field label="Email" required error={errors.email}>
              <input name="email" type="email" value={form.email} onChange={onChange} required />
            </Field>
            <Field label="Телефон" error={errors.phone}>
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
            <Field label="Пароль" required error={errors.password} hint="Минимум 8 символов">
              <input name="password" type="password" value={form.password} onChange={onChange} minLength="8" required />
            </Field>
            <Field label="Повторите пароль" required error={errors.passwordConfirm}>
              <input
                name="passwordConfirm"
                type="password"
                value={form.passwordConfirm}
                onChange={onChange}
                minLength="8"
                required
              />
            </Field>
          </div>

          <label className={`checkbox ${errors.agree ? 'checkbox--error' : ''}`}>
            <input name="agree" type="checkbox" checked={form.agree} onChange={onChange} />
            <span>Согласен на обработку персональных данных</span>
          </label>
          {errors.agree ? <span className="field__error">{errors.agree}</span> : null}

          {serverError ? <div className="alert alert--danger">{serverError}</div> : null}

          <Button type="submit" disabled={busy} className="btn--wide">
            {busy ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
          </Button>
        </form>

        <p className="auth__switch">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </div>
    </div>
  );
}

export default RegisterPage;
