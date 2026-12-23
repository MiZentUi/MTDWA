const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const swaggerUi = require('swagger-ui-express');

const config = require('./config');
const openapi = require('./openapi');
const { HttpError } = require('./utils/http');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const propertyRoutes = require('./routes/properties');
const dealRoutes = require('./routes/deals');
const documentRoutes = require('./routes/documents');
const paymentRoutes = require('./routes/payments');
const viewingRoutes = require('./routes/viewings');
const aiRoutes = require('./routes/ai');

const app = express();

app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: true,
    exposedHeaders: ['Content-Disposition'],
  })
);
app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    time: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    aiConfigured: Boolean(config.ai.baseUrl && config.ai.token),
  });
});

app.get('/api/openapi.json', (_req, res) => {
  res.json(openapi);
});
app.use(
  '/api/docs',
  swaggerUi.serve,
  swaggerUi.setup(openapi, {
    customSiteTitle: 'Realty API',
    swaggerOptions: { persistAuthorization: true },
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/deals', dealRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/viewings', viewingRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api', documentRoutes);

app.use('/api', (_req, _res, next) => next(new HttpError(404, 'API-метод не найден')));

const clientCandidates = [
  process.env.CLIENT_DIST,
  path.resolve(__dirname, '../client-dist'),
  path.resolve(__dirname, '../../client/dist'),
].filter(Boolean);
const clientDist = clientCandidates.find((candidate) => fs.existsSync(path.join(candidate, 'index.html')));

if (clientDist) {
  app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      message: 'Realty API работает. Клиентская сборка не найдена; запустите Vite на порту 5173.',
      docs: '/api/docs',
    });
  });
}

app.use((error, _req, res, _next) => {
  if (error instanceof mongoose.Error.ValidationError) {
    const fields = Object.fromEntries(
      Object.entries(error.errors).map(([key, value]) => [key, value.message])
    );
    return res.status(400).json({ message: 'Проверьте заполнение полей', fields });
  }
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: `Некорректное значение поля ${error.path}` });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ message: 'Такая запись уже существует' });
  }
  if (error?.name === 'MulterError') {
    const message = error.code === 'LIMIT_FILE_SIZE' ? 'Файл больше 10 МБ' : 'Ошибка загрузки файла';
    return res.status(400).json({ message });
  }
  if (error?.name === 'JsonWebTokenError' || error?.name === 'TokenExpiredError') {
    return res.status(401).json({ message: 'Сессия недействительна, войдите снова' });
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Слишком большой запрос' });
  }
  console.error('[error]', error);
  return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
});

module.exports = app;
