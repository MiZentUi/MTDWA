const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const { HttpError } = require('../utils/http');

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function readBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

async function resolveUser(req) {
  const token = readBearerToken(req);
  if (!token) {
    throw new HttpError(401, 'Требуется авторизация');
  }
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch (_error) {
    throw new HttpError(401, 'Срок действия сессии истёк, войдите снова');
  }
  const user = await User.findById(payload.sub);
  if (!user) {
    throw new HttpError(401, 'Пользователь не найден');
  }
  return user;
}

async function requireAuth(req, _res, next) {
  try {
    req.user = await resolveUser(req);
    next();
  } catch (error) {
    next(error);
  }
}

async function optionalAuth(req, _res, next) {
  const token = readBearerToken(req);
  if (!token) return next();
  try {
    req.user = await resolveUser(req);
  } catch (_error) {
    req.user = null;
  }
  next();
}

function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new HttpError(401, 'Требуется авторизация'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, 'Недостаточно прав для этого действия'));
    }
    return next();
  };
}

function canAccessDeal(user, deal) {
  if (!user || !deal) return false;
  if (user.role === 'admin' || user.role === 'agent') return true;
  return String(deal.client?._id || deal.client) === String(user._id);
}

module.exports = { signToken, requireAuth, optionalAuth, requireRole, canAccessDeal };
