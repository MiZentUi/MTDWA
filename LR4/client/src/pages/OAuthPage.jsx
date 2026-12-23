import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { Spinner } from '../components/ui.jsx';

function OAuthPage() {
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get('token');
    window.history.replaceState(null, '', window.location.pathname);
    if (!token) {
      setError('Токен внешнего входа не найден. Попробуйте войти снова.');
      return;
    }
    loginWithToken(token)
      .then(() => navigate('/dashboard', { replace: true }))
      .catch((loginError) => setError(loginError.message));
  }, [loginWithToken, navigate]);

  return (
    <div className="container section auth">
      <div className="auth__panel">
        <span className="eyebrow">Внешний вход</span>
        <h1>Завершаем вход</h1>
        {error ? (
          <>
            <div className="alert alert--danger">{error}</div>
            <Link className="text-link" to="/login">Вернуться к входу</Link>
          </>
        ) : (
          <Spinner label="Проверяем токен…" />
        )}
      </div>
    </div>
  );
}

export default OAuthPage;
