const mongoose = require('mongoose');
const app = require('./app');
const config = require('./config');
const { connectDatabase } = require('./db');
const { seedDatabase } = require('./seed');

async function start() {
  await connectDatabase(config.mongoUri);
  if (config.seedOnStart) {
    await seedDatabase();
  }
  const server = app.listen(config.port, () => {
    console.log(`[server] http://localhost:${config.port}`);
    console.log(`[server] API docs http://localhost:${config.port}/api/docs`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('[server] failed to start', error);
  process.exit(1);
});
