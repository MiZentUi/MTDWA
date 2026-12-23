const express = require('express');
const Viewing = require('../models/Viewing');
const Property = require('../models/Property');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, assert, isObjectId, HttpError } = require('../utils/http');

const router = express.Router();

const POPULATE = [
  { path: 'property', select: 'title city address price imageUrls' },
  { path: 'client', select: 'name email phone' },
];

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const filter = req.user.role === 'client' ? { client: req.user._id } : {};
    const items = await Viewing.find(filter).populate(POPULATE).sort({ scheduledAt: 1 });
    res.json({ items });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { propertyId, clientId, scheduledAt, note } = req.body;
    assert(isObjectId(propertyId), 'Выберите объект недвижимости');
    assert(scheduledAt, 'Укажите дату и время просмотра');
    assert(new Date(scheduledAt).getTime() > Date.now(), 'Дата просмотра должна быть в будущем');
    const property = await Property.findById(propertyId);
    if (!property) throw new HttpError(404, 'Объект не найден');
    const resolvedClient = req.user.role === 'client' ? req.user._id : clientId || req.user._id;
    const viewing = await Viewing.create({
      property: property._id,
      client: resolvedClient,
      scheduledAt,
      note: note || '',
    });
    res.status(201).json({ item: await viewing.populate(POPULATE) });
  })
);

router.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор просмотра');
    const viewing = await Viewing.findById(req.params.id);
    if (!viewing) throw new HttpError(404, 'Заявка на просмотр не найдена');
    const isOwner = String(viewing.client) === String(req.user._id);
    assert(isOwner || ['admin', 'agent'].includes(req.user.role), 'Нет доступа к заявке', 403);
    assert(['requested', 'confirmed', 'cancelled'].includes(req.body.status), 'Некорректный статус');
    if (req.user.role === 'client') {
      assert(req.body.status === 'cancelled', 'Клиент может только отменить заявку', 403);
    }
    viewing.status = req.body.status;
    if (req.body.note !== undefined) viewing.note = req.body.note;
    await viewing.save();
    res.json({ item: await viewing.populate(POPULATE) });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор просмотра');
    const viewing = await Viewing.findById(req.params.id);
    if (!viewing) throw new HttpError(404, 'Заявка на просмотр не найдена');
    const isOwner = String(viewing.client) === String(req.user._id);
    assert(isOwner || ['admin', 'agent'].includes(req.user.role), 'Нет доступа к заявке', 403);
    await viewing.deleteOne();
    res.status(204).end();
  })
);

module.exports = router;
