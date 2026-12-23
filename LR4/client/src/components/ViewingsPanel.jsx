import React, { useCallback, useEffect, useState } from 'react';
import { request } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { VIEWING_STATUS_LABELS, statusTone } from '../constants.js';
import { Badge, Button, EmptyState, Spinner, TimeCell, Toast } from './ui.jsx';
import { formatDate, resolveTimeZone } from '../utils/time.js';

function ViewingsPanel() {
  const { user, isStaff } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const timeZone = resolveTimeZone(user);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await request('/viewings');
      setItems(response.items || []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id, status) => {
    try {
      const response = await request(`/viewings/${id}`, { method: 'PATCH', body: { status } });
      setItems((current) => current.map((item) => (item._id === id ? response.item : item)));
      setMessage(`Статус просмотра: ${VIEWING_STATUS_LABELS[status]}`);
    } catch (updateError) {
      setError(updateError.message);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Удалить заявку на просмотр?')) return;
    try {
      await request(`/viewings/${id}`, { method: 'DELETE' });
      setItems((current) => current.filter((item) => item._id !== id));
      setMessage('Заявка удалена');
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  if (loading) return <Spinner label="Загружаем просмотры…" />;

  return (
    <section className="viewings" aria-labelledby="viewings-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow">onViewingSchedule</span>
          <h2 id="viewings-title">Заявки на просмотр</h2>
          <p>Клиент создаёт заявку на странице объекта, сотрудник подтверждает или отменяет её.</p>
        </div>
        <Button variant="ghost" onClick={load}>
          Обновить
        </Button>
      </div>
      {error ? <div className="alert alert--danger">{error}</div> : null}
      {items.length === 0 ? (
        <EmptyState title="Заявок нет" text="Выберите объект в каталоге и назначьте просмотр." />
      ) : (
        <div className="table-wrap panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Объект</th>
                <th>Клиент</th>
                <th>Когда</th>
                <th>Статус</th>
                <th>Создана</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((viewing) => (
                <tr key={viewing._id}>
                  <td>
                    <strong>{viewing.property?.title}</strong>
                    <span>{viewing.property?.city}</span>
                  </td>
                  <td>
                    {viewing.client?.name}
                    <span>{viewing.client?.phone}</span>
                  </td>
                  <td>
                    {formatDate(viewing.scheduledAt, timeZone)}
                    <span>{timeZone}</span>
                  </td>
                  <td>
                    <Badge tone={statusTone(viewing.status)}>{VIEWING_STATUS_LABELS[viewing.status]}</Badge>
                  </td>
                  <td>
                    <TimeCell value={viewing.createdAt} />
                  </td>
                  <td className="table-actions">
                    {isStaff ? (
                      <>
                        <button type="button" className="text-link" onClick={() => setStatus(viewing._id, 'confirmed')}>
                          Подтвердить
                        </button>
                        <button type="button" className="text-link" onClick={() => setStatus(viewing._id, 'cancelled')}>
                          Отменить
                        </button>
                      </>
                    ) : viewing.status !== 'cancelled' ? (
                      <button type="button" className="text-link" onClick={() => setStatus(viewing._id, 'cancelled')}>
                        Отменить
                      </button>
                    ) : null}
                    <button type="button" className="text-link text-link--danger" onClick={() => remove(viewing._id)}>
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Toast message={message} tone="success" onClose={() => setMessage('')} />
    </section>
  );
}

export default ViewingsPanel;
