const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config');
const { signToken, requireAuth } = require('../middleware/auth');
const { asyncHandler, assert, HttpError } = require('../utils/http');

const router = express.Router();

function validTimezone(timezone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format(new Date());
    return true;
  } catch (_error) {
    return false;
  }
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, passwordConfirm, phone = '', timezone = 'Europe/Minsk' } = req.body;
    assert(name && String(name).trim().length >= 2, 'Укажите имя (минимум 2 символа)');
    assert(email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Укажите корректный email');
    assert(typeof password === 'string' && password.length >= 8, 'Пароль должен быть не короче 8 символов');
    assert(password === passwordConfirm, 'Пароли не совпадают');
    assert(validTimezone(timezone), 'Неизвестный часовой пояс');
    assert(!phone || /^[+0-9 ()-]{7,20}$/.test(phone), 'Некорректный телефон');

    const exists = await User.findOne({ email: String(email).toLowerCase().trim() });
    assert(!exists, 'Пользователь с таким email уже зарегистрирован', 409);

    const user = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      passwordHash: password,
      phone,
      timezone,
      role: 'client',
    });

    res.status(201).json({ token: signToken(user), user: user.publicProfile() });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    assert(email && password, 'Введите email и пароль');

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+passwordHash');
    if (!user) {
      throw new HttpError(401, 'Неверный email или пароль');
    }
    const matches = await user.comparePassword(password);
    if (!matches) {
      throw new HttpError(401, 'Неверный email или пароль');
    }

    res.json({ token: signToken(user), user: user.publicProfile() });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user.publicProfile() });
  })
);

router.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name, phone, timezone } = req.body;
    if (name !== undefined) {
      assert(String(name).trim().length >= 2, 'Имя должно содержать минимум 2 символа');
      req.user.name = String(name).trim();
    }
    if (phone !== undefined) {
      assert(!phone || /^[+0-9 ()-]{7,20}$/.test(phone), 'Некорректный телефон');
      req.user.phone = phone;
    }
    if (timezone !== undefined) {
      assert(validTimezone(timezone), 'Неизвестный часовой пояс');
      req.user.timezone = timezone;
    }
    await req.user.save();
    res.json({ user: req.user.publicProfile() });
  })
);

router.get('/providers', (_req, res) => {
  res.json({ google: Boolean(config.google.clientId && config.google.clientSecret) });
});

router.get(
  '/google',
  asyncHandler(async (_req, res) => {
    assert(
      config.google.clientId && config.google.clientSecret,
      'Вход через Google не настроен. Добавьте GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET.',
      503
    );
    const state = jwt.sign({ purpose: 'google-oauth', nonce: crypto.randomBytes(12).toString('hex') }, config.jwtSecret, {
      expiresIn: '10m',
    });
    const params = new URLSearchParams({
      client_id: config.google.clientId,
      redirect_uri: config.google.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'online',
      prompt: 'select_account',
      state,
    });
    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  })
);

router.get(
  '/google/callback',
  asyncHandler(async (req, res) => {
    const { code, state, error } = req.query;
    if (error || !code) {
      return res.redirect(`${config.clientUrl}/login#error=${encodeURIComponent('Вход через Google отменён')}`);
    }
    try {
      jwt.verify(String(state || ''), config.jwtSecret);
    } catch (_error) {
      throw new HttpError(400, 'Некорректное состояние OAuth');
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: config.google.clientId,
        client_secret: config.google.clientSecret,
        code: String(code),
        grant_type: 'authorization_code',
        redirect_uri: config.google.callbackUrl,
      }),
    });
    if (!tokenResponse.ok) {
      throw new HttpError(502, 'Google не подтвердил вход');
    }
    const tokens = await tokenResponse.json();

    const infoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!infoResponse.ok) {
      throw new HttpError(502, 'Не удалось получить профиль Google');
    }
    const info = await infoResponse.json();
    const email = String(info.email || '').toLowerCase();

    let user = await User.findOne({ $or: [{ googleId: info.sub }, { email }] });
    if (!user) {
      user = await User.create({
        name: info.name || email.split('@')[0] || 'Пользователь Google',
        email,
        googleId: info.sub,
        avatarUrl: info.picture || '',
        role: 'client',
        timezone: 'Europe/Minsk',
      });
    } else if (!user.googleId) {
      user.googleId = info.sub;
      if (info.picture && !user.avatarUrl) user.avatarUrl = info.picture;
      await user.save();
    }

    return res.redirect(`${config.clientUrl}/oauth#token=${encodeURIComponent(signToken(user))}`);
  })
);

module.exports = router;
