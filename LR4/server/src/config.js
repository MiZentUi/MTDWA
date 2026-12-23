const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

module.exports = {
  port: Number(process.env.PORT || 4000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/realty_lr4',
  jwtSecret: process.env.JWT_SECRET || 'lr4-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  publicUrl: process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 4000}`,
  seedOnStart: process.env.SEED_ON_START === 'true',
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackUrl:
      process.env.GOOGLE_CALLBACK_URL ||
      `${process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 4000}`}/api/auth/google/callback`,
  },
  ai: {
    baseUrl: (process.env.CLOUDFLARE_AI_BASE_URL || '').trim().replace(/\/$/, ''),
    token: (process.env.CLOUDFLARE_AI_API_TOKEN || '').trim(),
    model: (process.env.CLOUDFLARE_AI_MODEL || '@cf/mistralai/mistral-small-3.1-24b-instruct').trim(),
    maxTokens: Number(process.env.CLOUDFLARE_AI_MAX_TOKENS || 1800),
    timeoutMs: Number(process.env.CLOUDFLARE_AI_TIMEOUT_MS || 60000),
  },
};
