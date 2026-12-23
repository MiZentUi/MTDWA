import React, { useEffect, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { resolveTimeZone, formatDate } from '../utils/time.js';
import { ROLE_LABELS } from '../constants.js';
import { Button } from './ui.jsx';

function Navbar() {
  const { user, isAuthenticated, isStaff, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [now, setNow] = useState(new Date());
  const navigate = useNavigate();
  const timeZone = resolveTimeZone(user);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, []);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand__mark">R</span>
          <span>
            <b>Realty</b>
            <small>агентство недвижимости</small>
          </span>
        </Link>

        <button
          type="button"
          className="site-header__burger"
          onClick={() => setMenuOpen((value) => !value)}
          aria-expanded={menuOpen}
          aria-label="Открыть меню"
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`site-nav ${menuOpen ? 'site-nav--open' : ''}`}>
          <NavLink to="/" onClick={() => setMenuOpen(false)}>
            Главная
          </NavLink>
          <NavLink to="/catalog" onClick={() => setMenuOpen(false)}>
            Каталог
          </NavLink>
          {isAuthenticated ? (
            <NavLink to="/dashboard" onClick={() => setMenuOpen(false)}>
              Кабинет
            </NavLink>
          ) : null}
          <a href="/api/docs" target="_blank" rel="noreferrer">
            API
          </a>
        </nav>

        <div className="site-header__account">
          <div className="clock" title={`Часовой пояс: ${timeZone}`}>
            <span>{formatDate(now, timeZone, { dateStyle: 'medium', timeStyle: 'medium' })}</span>
            <small>{timeZone}</small>
          </div>
          {isAuthenticated ? (
            <>
              <div className="account-chip">
                <span className="account-chip__avatar">{user.name.slice(0, 1).toUpperCase()}</span>
                <span>
                  <b>{user.name}</b>
                  <small>{ROLE_LABELS[user.role] || user.role}</small>
                </span>
              </div>
              <Button variant="ghost" size="sm" className="site-header__logout" onClick={handleLogout}>
                Выйти
              </Button>
            </>
          ) : (
            <Link className="btn btn--primary btn--sm" to="/login">
              Войти
            </Link>
          )}
        </div>
      </div>
      {isStaff ? <div className="staff-ribbon">Режим сотрудника: доступны управление объектами, сделками и документами</div> : null}
    </header>
  );
}

export default Navbar;
