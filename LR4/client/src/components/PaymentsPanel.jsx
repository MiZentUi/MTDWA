import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { request } from '../api.js';
import { Badge, Button, EmptyState, Field, Spinner, TimeCell, Toast } from './ui.jsx';
import { formatDate, formatMoney, resolveTimeZone } from '../utils/time.js';

const REMINDER_KEY = 'realty_lease_reminder_at';

function PaymentsPanel({ user = null }) {
  const [payments, setPayments] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(Date.now());
  const [form, setForm] = useState({ dealId: '', dueDate: '', amount: '', note: '' });
  const timeZone = resolveTimeZone(user);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [paymentsResponse, dealsResponse] = await Promise.all([request('/payments'), request('/deals')]);
      setPayments(paymentsResponse.items || []);
      setDeals((dealsResponse.items || []).filter((deal) => deal.property?.dealKind === 'rent'));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const overdue = useMemo(
    () => payments.filter((payment) => !payment.paid && new Date(payment.dueDate).getTime() < now),
    [payments, now]
  );

  useEffect(() => {
    if (!overdue.length) return undefined;
    const last = Number(localStorage.getItem(REMINDER_KEY) || 0);
    if (Date.now() - last < 30 * 60 * 1000) return undefined;
    const timer = setTimeout(() => {
      setMessage(`Напоминание: просрочено платежей по аренде — ${overdue.length}. Проверьте список ниже.`);
      localStorage.setItem(REMINDER_KEY, String(Date.now()));
    }, 1500);
    return () => clearTimeout(timer);
  }, [overdue.length]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => {
      if (name === 'dealId') {
        const selected = deals.find((deal) => deal._id === value);
        return { ...current, dealId: value, amount: selected ? String(selected.amount) : current.amount };
      }
      return { ...current, [name]: value };
    });
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await request('/payments', {
        method: 'POST',
        body: {
          dealId: form.dealId,
          dueDate: new Date(form.dueDate).toISOString(),
          amount: Number(form.amount),
          note: form.note,
        },
      });
      setForm({ dealId: '', dueDate: '', amount: '', note: '' });
      setMessage('Платёж добавлен');
      await load();
    } catch (createError) {
      setError(createError.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePay = async (id) => {
    setError('');
    try {
      await request(`/payments/${id}/pay`, { method: 'PATCH' });
      setMessage('Платёж отмечен оплаченным');
      await load();
    } catch (payError) {
      setError(payError.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить платёж?')) return;
    try {
      await request(`/payments/${id}`, { method: 'DELETE' });
      setMessage('Платёж удалён');
      await load();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const dismissReminder = () => {
    setMessage('');
    localStorage.setItem(REMINDER_KEY, String(Date.now()));
  };

  if (loading) return <Spinner label="Загружаем платежи…" />;

  return (
    <section className="payments" aria-labelledby="payments-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow">setTimeout + localStorage</span>
          <h2 id="payments-title">Платежи по аренде</h2>
          <p>Напоминание о просрочке появляется автоматически; время последнего показа сохраняется в localStorage.</p>
        </div>
        <Badge tone={overdue.length ? 'danger' : 'success'}>
          {overdue.length ? `Просрочено: ${overdue.length}` : 'Просрочек нет'}
        </Badge>
      </div>

      {error ? <div className="alert alert--danger">{error}</div> : null}

      <div className="payments__grid">
        <form className="panel" onSubmit={handleCreate}>
          <h3>Добавить платёж</h3>
          <Field label="Сделка аренды" required>
            <select name="dealId" value={form.dealId} onChange={onChange} required>
              <option value="">— выберите сделку —</option>
              {deals.map((deal) => (
                <option key={deal._id} value={deal._id}>
                  {deal.property?.title} · {deal.client?.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Дата платежа" required>
            <input name="dueDate" type="date" value={form.dueDate} onChange={onChange} required />
          </Field>
          <Field label="Сумма, BYN" required>
            <input name="amount" type="number" min="1" value={form.amount} onChange={onChange} required />
          </Field>
          <Field label="Комментарий">
            <input name="note" value={form.note} onChange={onChange} placeholder="Например, оплата за месяц" />
          </Field>
          <Button type="submit" disabled={busy}>
            Добавить
          </Button>
        </form>

        <div className="panel table-panel">
          <div className="table-toolbar">
            <strong>Все платежи</strong>
            <span className="muted">Обновление таймера: каждые 30 секунд</span>
          </div>
          {payments.length === 0 ? (
            <EmptyState title="Платежей нет" text="Добавьте платёж по сделке аренды." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Объект</th>
                    <th>Срок</th>
                    <th>Сумма</th>
                    <th>Статус</th>
                    <th>Создан</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => {
                    const late = !payment.paid && new Date(payment.dueDate).getTime() < now;
                    const days = Math.ceil((new Date(payment.dueDate).getTime() - now) / 86400000);
                    return (
                      <tr key={payment._id} className={late ? 'row--danger' : ''}>
                        <td>
                          <strong>{payment.deal?.property?.title || 'Аренда'}</strong>
                          <span>{payment.deal?.client?.name}</span>
                        </td>
                        <td>
                          {formatDate(payment.dueDate, timeZone)}
                          <span className={late ? 'text-danger' : 'muted'}>
                            {payment.paid ? 'оплачено' : late ? `просрочено на ${Math.abs(days)} дн.` : `через ${days} дн.`}
                          </span>
                        </td>
                        <td>{formatMoney(payment.amount)}</td>
                        <td>
                          <Badge tone={payment.paid ? 'success' : late ? 'danger' : 'warning'}>
                            {payment.paid ? 'Оплачен' : late ? 'Просрочен' : 'Ожидается'}
                          </Badge>
                        </td>
                        <td>
                          <TimeCell value={payment.createdAt} />
                        </td>
                        <td className="table-actions">
                          {!payment.paid ? (
                            <button type="button" className="text-link" onClick={() => handlePay(payment._id)}>
                              Отметить оплату
                            </button>
                          ) : null}
                          <button type="button" className="text-link text-link--danger" onClick={() => handleDelete(payment._id)}>
                            Удалить
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Toast message={message} tone={overdue.length ? 'warning' : 'success'} onClose={dismissReminder} timeout={7000} />
    </section>
  );
}

export default PaymentsPanel;
