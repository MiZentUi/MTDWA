import React from 'react';
import { request, uploadDocument, downloadDocument } from '../api.js';
import { DEAL_STATUS_LABELS, DOCUMENT_STATUS_LABELS, DOCUMENT_TYPE_LABELS, statusTone as tone } from '../constants.js';
import { Badge, Button, EmptyState, Field, Spinner, StatusBadge, TimeCell, Toast } from './ui.jsx';
import { formatDate, formatMoney, resolveTimeZone } from '../utils/time.js';

class DealManager extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      deals: [],
      documents: [],
      properties: [],
      clients: [],
      agents: [],
      selectedId: '',
      loading: true,
      busy: false,
      error: '',
      message: '',
      form: {
        propertyId: '',
        clientId: '',
        managerId: '',
        amount: '',
        commissionPercent: '3',
        notes: '',
      },
      upload: {
        title: '',
        type: 'contract',
        file: null,
        progress: 0,
        uploading: false,
      },
      pipeline: [],
    };
  }

  componentDidMount() {
    this.loadAll();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.user?.id !== this.props.user?.id || prevProps.refreshKey !== this.props.refreshKey) {
      this.loadAll();
    }
  }

  loadAll = async () => {
    this.setState({ loading: true, error: '' });
    try {
      const [dealsResponse, propertiesResponse] = await Promise.all([
        request('/deals'),
        request('/properties?limit=100'),
      ]);
      const updates = {
        deals: dealsResponse.items || [],
        properties: propertiesResponse.items || [],
        loading: false,
      };
      if (['admin', 'agent'].includes(this.props.user?.role)) {
        const [clientsResponse, agentsResponse] = await Promise.all([
          request('/users?role=client'),
          request('/users?role=agent'),
        ]);
        updates.clients = clientsResponse.users || [];
        updates.agents = agentsResponse.users || [];
      }
      this.setState(updates, () => {
        const first = updates.deals[0];
        if (!this.state.selectedId && first) {
          this.selectDeal(first._id);
        }
      });
    } catch (error) {
      this.setState({ error: error.message, loading: false });
    }
  };

  selectDeal = async (id) => {
    this.setState({ selectedId: id, documents: [], pipeline: [] });
    if (!id) return;
    try {
      const response = await request(`/deals/${id}/documents`);
      this.setState({ documents: response.items || [] });
    } catch (error) {
      this.setState({ error: error.message });
    }
  };

  onDealManage = (event) => {
    this.selectDeal(event.target.value);
  };

  handleInput = (event) => {
    const { name, value } = event.target;
    this.setState((state) => ({ form: { ...state.form, [name]: value } }));
  };

  onClientMatch = (event) => {
    this.setState((state) => ({ form: { ...state.form, clientId: event.target.value } }));
  };

  handleUploadInput = (event) => {
    const { name, value, files } = event.target;
    this.setState((state) => ({
      upload: { ...state.upload, [name]: files ? files[0] : value },
    }));
  };

  handleCreateDeal = async (event) => {
    event.preventDefault();
    this.setState({ busy: true, error: '', message: '' });
    try {
      const body = {
        propertyId: this.state.form.propertyId,
        amount: Number(this.state.form.amount) || undefined,
        commissionPercent: Number(this.state.form.commissionPercent) || 3,
        notes: this.state.form.notes,
      };
      if (['admin', 'agent'].includes(this.props.user?.role)) {
        body.clientId = this.state.form.clientId;
        body.managerId = this.state.form.managerId;
      }
      const response = await request('/deals', { method: 'POST', body });
      this.setState((state) => ({
        deals: [response.item, ...state.deals],
        selectedId: response.item._id,
        message: 'Сделка создана',
        busy: false,
        form: { ...state.form, propertyId: '', amount: '', notes: '' },
      }));
      this.selectDeal(response.item._id);
    } catch (error) {
      this.setState({ error: error.message, busy: false });
    }
  };

  handleStatusChange = async (event) => {
    const status = event.target.value;
    const id = this.state.selectedId;
    if (!id) return;
    this.setState({ busy: true, error: '' });
    try {
      const body = { status };
      if (status === 'closed') body.closingDate = new Date().toISOString();
      const response = await request(`/deals/${id}`, { method: 'PUT', body });
      this.setState((state) => ({
        deals: state.deals.map((deal) => (deal._id === id ? response.item : deal)),
        message: `Статус изменён: ${DEAL_STATUS_LABELS[status] || status}`,
        busy: false,
      }));
    } catch (error) {
      this.setState({ error: error.message, busy: false });
    }
  };

  handleDeleteDeal = async () => {
    const id = this.state.selectedId;
    if (!id || !window.confirm('Удалить сделку вместе с документами и платежами?')) return;
    this.setState({ busy: true, error: '' });
    try {
      await request(`/deals/${id}`, { method: 'DELETE' });
      this.setState((state) => ({
        deals: state.deals.filter((deal) => deal._id !== id),
        selectedId: '',
        documents: [],
        pipeline: [],
        message: 'Сделка удалена',
        busy: false,
      }));
    } catch (error) {
      this.setState({ error: error.message, busy: false });
    }
  };

  onDocumentUpload = async (event) => {
    event.preventDefault();
    const { selectedId, upload } = this.state;
    if (!selectedId) {
      this.setState({ error: 'Сначала выберите сделку' });
      return;
    }
    if (!upload.file) {
      this.setState({ error: 'Выберите файл документа' });
      return;
    }
    this.setState((state) => ({
      upload: { ...state.upload, uploading: true, progress: 0 },
      error: '',
      message: '',
    }));
    try {
      const formData = new FormData();
      formData.append('file', upload.file);
      formData.append('title', upload.title || upload.file.name);
      formData.append('type', upload.type);
      await uploadDocument(selectedId, formData, (progress) => {
        this.setState((state) => ({ upload: { ...state.upload, progress } }));
      });
      const response = await request(`/deals/${selectedId}/documents`);
      this.setState((state) => ({
        documents: response.items || [],
        upload: { title: '', type: 'contract', file: null, progress: 100, uploading: false },
        message: 'Документ загружен через XMLHttpRequest',
      }));
    } catch (error) {
      this.setState((state) => ({
        error: error.message,
        upload: { ...state.upload, uploading: false },
      }));
    }
  };

  handleVerifyDocument = async (id, status) => {
    try {
      const response = await request(`/documents/${id}`, { method: 'PATCH', body: { status } });
      this.setState((state) => ({
        documents: state.documents.map((document) => (document._id === id ? response.item : document)),
        message: 'Статус документа обновлён',
      }));
    } catch (error) {
      this.setState({ error: error.message });
    }
  };

  handleDeleteDocument = async (id) => {
    if (!window.confirm('Удалить документ?')) return;
    try {
      await request(`/documents/${id}`, { method: 'DELETE' });
      this.setState((state) => ({
        documents: state.documents.filter((document) => document._id !== id),
        message: 'Документ удалён',
      }));
    } catch (error) {
      this.setState({ error: error.message });
    }
  };

  setPipelineStep = (key, status, text = '') => {
    this.setState((state) => ({
      pipeline: state.pipeline.map((step) =>
        step.key === key ? { ...step, status, text: text || step.text } : step
      ),
    }));
  };

  onContract = async () => {
    const id = this.state.selectedId;
    if (!id) {
      this.setState({ error: 'Выберите сделку' });
      return;
    }
    const steps = [
      { key: 'check', label: 'Проверка документов', status: 'pending' },
      { key: 'sign', label: 'Подписание', status: 'pending' },
      { key: 'register', label: 'Регистрация', status: 'pending' },
      { key: 'commission', label: 'Расчёт комиссии', status: 'pending' },
    ];
    this.setState({ pipeline: steps, busy: true, error: '', message: '' });

    try {
      const documents = await request(`/deals/${id}/documents`);
      if (!documents.items?.length) {
        throw new Error('Загрузите хотя бы один документ перед запуском сделки');
      }
      this.setPipelineStep('check', 'done', `Найдено документов: ${documents.items.length}`);

      const signed = await request(`/deals/${id}`, { method: 'PUT', body: { status: 'signed' } });
      this.setPipelineStep('sign', 'done', `Подписано: ${formatDate(signed.item.updatedAt)}`);

      const registered = await request(`/deals/${id}`, { method: 'PUT', body: { status: 'registered' } });
      this.setPipelineStep('register', 'done', `Регистрация: ${formatDate(registered.item.updatedAt)}`);

      const commission = registered.item.commissionAmount;
      const closed = await request(`/deals/${id}`, {
        method: 'PUT',
        body: { status: 'closed', closingDate: new Date().toISOString() },
      });
      this.setPipelineStep('commission', 'done', `Комиссия: ${formatMoney(commission)}`);

      this.setState((state) => ({
        deals: state.deals.map((deal) => (deal._id === id ? closed.item : deal)),
        busy: false,
        message: `Цепочка завершена. Комиссия ${formatMoney(commission)} рассчитана.`,
      }));
    } catch (error) {
      this.setState((state) => ({
        error: error.message,
        busy: false,
        pipeline: state.pipeline.map((step) =>
          step.status === 'pending' ? { ...step, status: 'error' } : step
        ),
      }));
    }
  };

  render() {
    const { user } = this.props;
    const isStaff = ['admin', 'agent'].includes(user?.role);
    const {
      deals,
      documents,
      properties,
      clients,
      agents,
      selectedId,
      loading,
      busy,
      error,
      message,
      form,
      upload,
      pipeline,
    } = this.state;
    const selected = deals.find((deal) => deal._id === selectedId);
    const timeZone = resolveTimeZone(user);

    if (loading) return <Spinner label="Загружаем сделки…" />;

    return (
      <section className="deal-manager" aria-labelledby="deal-manager-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">DealManager · классовый компонент</span>
            <h2 id="deal-manager-title">Сделки и документы</h2>
            <p>Проверка документов, подписание, регистрация и расчёт комиссии выполняются цепочкой Promise.</p>
          </div>
          <Button variant="ghost" onClick={this.loadAll} disabled={busy}>
            Обновить
          </Button>
        </div>

        {error ? <div className="alert alert--danger">{error}</div> : null}

        <div className="deal-manager__layout">
          <aside className="deal-list">
            <label className="field">
              <span className="field__label">Выбранная сделка</span>
              <select value={selectedId} onChange={this.onDealManage}>
                <option value="">— выберите сделку —</option>
                {deals.map((deal) => (
                  <option key={deal._id} value={deal._id}>
                    {deal.property?.title || 'Объект'} — {DEAL_STATUS_LABELS[deal.status] || deal.status}
                  </option>
                ))}
              </select>
            </label>

            <div className="deal-list__items">
              {deals.length === 0 ? <EmptyState title="Сделок пока нет" text="Создайте первую сделку по объекту из каталога." /> : null}
              {deals.map((deal) => (
                <button
                  type="button"
                  key={deal._id}
                  className={`deal-list__item ${deal._id === selectedId ? 'is-active' : ''}`}
                  onClick={() => this.selectDeal(deal._id)}
                >
                  <strong>{deal.property?.title || 'Объект'}</strong>
                  <span>{formatMoney(deal.amount)}</span>
                  <StatusBadge status={deal.status} labels={DEAL_STATUS_LABELS} tone={tone(deal.status)} />
                </button>
              ))}
            </div>
          </aside>

          <div className="deal-detail">
            {selected ? (
              <>
                <header className="deal-detail__header">
                  <div>
                    <h3>{selected.property?.title}</h3>
                    <p>
                      {selected.property?.city}, {selected.property?.address}
                    </p>
                  </div>
                  <StatusBadge status={selected.status} labels={DEAL_STATUS_LABELS} tone={tone(selected.status)} />
                </header>

                <div className="detail-grid">
                  <div>
                    <small>Клиент</small>
                    <strong>{selected.client?.name || '—'}</strong>
                    <span>{selected.client?.email}</span>
                  </div>
                  <div>
                    <small>Менеджер</small>
                    <strong>{selected.manager?.name || '—'}</strong>
                    <span>{selected.manager?.email}</span>
                  </div>
                  <div>
                    <small>Сумма</small>
                    <strong>{formatMoney(selected.amount)}</strong>
                    <span>Комиссия {selected.commissionPercent}% = {formatMoney(selected.commissionAmount)}</span>
                  </div>
                  <div>
                    <small>Даты</small>
                    <TimeCell value={selected.createdAt} prefix="Создана: " />
                  </div>
                </div>

                {selected.notes ? <p className="deal-detail__notes">{selected.notes}</p> : null}

                {isStaff ? (
                  <div className="deal-detail__controls">
                    <Field label="Статус сделки">
                      <select value={selected.status} onChange={this.handleStatusChange} disabled={busy}>
                        {Object.entries(DEAL_STATUS_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Button variant="danger" onClick={this.handleDeleteDeal} disabled={busy}>
                      Удалить сделку
                    </Button>
                  </div>
                ) : null}

                <div className="pipeline">
                  <div className="pipeline__header">
                    <h4>Цепочка сделки</h4>
                    <Button onClick={this.onContract} disabled={busy || !isStaff} title={!isStaff ? 'Доступно сотруднику' : ''}>
                      {busy ? 'Выполняется…' : 'Провести сделку'}
                    </Button>
                  </div>
                  <ol className="pipeline__steps">
                    {(pipeline.length ? pipeline : [
                      { key: 'check', label: 'Проверка документов', status: 'idle' },
                      { key: 'sign', label: 'Подписание', status: 'idle' },
                      { key: 'register', label: 'Регистрация', status: 'idle' },
                      { key: 'commission', label: 'Расчёт комиссии', status: 'idle' },
                    ]).map((step) => (
                      <li key={step.key} className={`pipeline-step pipeline-step--${step.status}`}>
                        <span className="pipeline-step__dot" />
                        <div>
                          <strong>{step.label}</strong>
                          {step.text ? <small>{step.text}</small> : null}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="documents">
                  <div className="documents__header">
                    <h4>Документы сделки</h4>
                    <span className="muted">{documents.length} шт.</span>
                  </div>
                  {documents.length === 0 ? (
                    <EmptyState title="Документов нет" text="Загрузите договор, паспорт или акт." />
                  ) : (
                    <ul className="document-list">
                      {documents.map((document) => (
                        <li key={document._id} className="document-list__item">
                          <div>
                            <strong>{document.title}</strong>
                            <span>
                              {DOCUMENT_TYPE_LABELS[document.type] || document.type} · {Math.ceil(document.size / 1024)} КБ ·{' '}
                              {formatDate(document.createdAt, timeZone)}
                            </span>
                          </div>
                          <div className="document-list__actions">
                            <Badge tone={document.status === 'verified' ? 'success' : document.status === 'rejected' ? 'danger' : 'warning'}>
                              {DOCUMENT_STATUS_LABELS[document.status] || document.status}
                            </Badge>
                            <button type="button" className="text-link" onClick={() => downloadDocument(document._id, document.fileName)}>
                              Скачать
                            </button>
                            {isStaff ? (
                              <select
                                value={document.status}
                                onChange={(event) => this.handleVerifyDocument(document._id, event.target.value)}
                                aria-label="Статус документа"
                              >
                                <option value="pending">На проверке</option>
                                <option value="verified">Проверен</option>
                                <option value="rejected">Отклонён</option>
                              </select>
                            ) : null}
                            <button type="button" className="text-link text-link--danger" onClick={() => this.handleDeleteDocument(document._id)}>
                              Удалить
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form className="upload-form" onSubmit={this.onDocumentUpload}>
                    <div className="form-grid form-grid--three">
                      <Field label="Название">
                        <input name="title" value={upload.title} onChange={this.handleUploadInput} placeholder="Например, договор аренды" />
                      </Field>
                      <Field label="Тип">
                        <select name="type" value={upload.type} onChange={this.handleUploadInput}>
                          {Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Файл" hint="PDF, DOC/DOCX, JPG, PNG или WEBP до 10 МБ">
                        <input name="file" type="file" onChange={this.handleUploadInput} />
                      </Field>
                    </div>
                    {upload.uploading ? (
                      <div className="progress" aria-live="polite">
                        <div className="progress__bar" style={{ width: `${upload.progress}%` }} />
                        <span>{upload.progress}%</span>
                      </div>
                    ) : null}
                    <Button type="submit" disabled={upload.uploading}>
                      Загрузить документ
                    </Button>
                  </form>
                </div>
              </>
            ) : (
              <EmptyState title="Выберите сделку" text="Слева можно выбрать сделку или создать новую." />
            )}

            {isStaff ? (
              <details className="create-panel" open={deals.length === 0}>
                <summary>Новая сделка</summary>
                <form onSubmit={this.handleCreateDeal}>
                  <div className="form-grid form-grid--two">
                    <Field label="Объект" required>
                      <select name="propertyId" value={form.propertyId} onChange={this.handleInput} required>
                        <option value="">— выберите объект —</option>
                        {properties.map((property) => (
                          <option key={property._id} value={property._id}>
                            {property.title} · {property.city}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Клиент" required>
                      <select name="clientId" value={form.clientId} onChange={this.onClientMatch} required>
                        <option value="">— выберите клиента —</option>
                        {clients.map((client) => (
                          <option key={client.id} value={client.id}>
                            {client.name} · {client.email}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Менеджер">
                      <select name="managerId" value={form.managerId} onChange={this.handleInput}>
                        <option value="">Автоматически</option>
                        {agents.map((agent) => (
                          <option key={agent.id} value={agent.id}>
                            {agent.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Сумма, BYN">
                      <input name="amount" type="number" min="1" value={form.amount} onChange={this.handleInput} placeholder="По цене объекта" />
                    </Field>
                    <Field label="Комиссия, %">
                      <input name="commissionPercent" type="number" min="0" max="100" step="0.1" value={form.commissionPercent} onChange={this.handleInput} />
                    </Field>
                    <Field label="Комментарий">
                      <input name="notes" value={form.notes} onChange={this.handleInput} placeholder="Комментарий к сделке" />
                    </Field>
                  </div>
                  <Button type="submit" disabled={busy}>
                    Создать сделку
                  </Button>
                </form>
              </details>
            ) : null}
          </div>
        </div>

        <Toast message={message} tone="success" onClose={() => this.setState({ message: '' })} />
      </section>
    );
  }
}

DealManager.defaultProps = {
  user: null,
  refreshKey: 0,
};

export default DealManager;
