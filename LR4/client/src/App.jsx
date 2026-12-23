import React, { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import OAuthPage from './pages/OAuthPage.jsx';
import PropertyPage from './pages/PropertyPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);
  return null;
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('React error boundary', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="container section">
          <div className="alert alert--danger">Что-то пошло не так: {this.state.error.message}</div>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            Перезагрузить
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <ErrorBoundary>
      <ScrollToTop />
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/properties/:id" element={<PropertyPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/oauth" element={<OAuthPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="container site-footer__inner">
          <div>
            <strong>Realty</strong>
            <p>Агентство недвижимости: продажа, аренда, сопровождение сделок и AI-консультант.</p>
            <small>© {new Date().getFullYear()} Realty. Учебный проект.</small>
          </div>
          <div>
            <strong>Навигация</strong>
            <Link to="/catalog">Каталог</Link>
            <Link to="/dashboard">Личный кабинет</Link>
            <a href="/api/docs" target="_blank" rel="noreferrer">API-документация</a>
          </div>
          <div>
            <strong>Контакты</strong>
            <span>Минск, пр-т Независимости, 1</span>
            <span>+375 (29) 000-00-00</span>
            <span>hello@realty.local</span>
          </div>
        </div>
      </footer>
    </ErrorBoundary>
  );
}

export default App;
