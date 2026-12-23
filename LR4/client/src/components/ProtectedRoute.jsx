import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { Spinner } from './ui.jsx';

function ProtectedRoute({ children, staffOnly = false }) {
  const { loading, isAuthenticated, isStaff } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Проверяем сессию…" />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (staffOnly && !isStaff) {
    return (
      <section className="container section">
        <div className="alert alert--warning">
          Раздел доступен только сотрудникам агентства. Войдите как агент или администратор.
        </div>
      </section>
    );
  }
  return children;
}

export default ProtectedRoute;
