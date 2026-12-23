import React from 'react';
import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="container section not-found">
      <span className="eyebrow">404</span>
      <h1>Страница не найдена</h1>
      <p>Возможно, объект уже снят с продажи или ссылка устарела.</p>
      <div className="not-found__actions">
        <Link className="btn btn--primary" to="/catalog">В каталог</Link>
        <Link className="btn btn--secondary" to="/">На главную</Link>
      </div>
    </div>
  );
}

export default NotFoundPage;
