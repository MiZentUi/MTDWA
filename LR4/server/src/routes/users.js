const express = require('express');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../utils/http');

const router = express.Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { role } = req.query;
    const filter = {};
    if (role) filter.role = role;

    if (req.user.role === 'client') {
      return res.json({ users: [req.user.publicProfile()] });
    }

    const users = await User.find(filter).sort({ name: 1 }).limit(200);
    return res.json({ users: users.map((user) => user.publicProfile()) });
  })
);

module.exports = router;
