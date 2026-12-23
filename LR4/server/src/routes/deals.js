const express = require('express');
const Deal = require('../models/Deal');
const Property = require('../models/Property');
const User = require('../models/User');
const DealDocument = require('../models/DealDocument');
const LeasePayment = require('../models/LeasePayment');
const { requireAuth, requireRole, canAccessDeal } = require('../middleware/auth');
const { asyncHandler, assert, isObjectId, HttpError } = require('../utils/http');

const router = express.Router();
const POPULATE = [
  { path: 'property', select: 'title city address price dealKind status imageUrls' },
  { path: 'client', select: 'name email phone timezone role' },
  { path: 'manager', select: 'name email role' },
];

async function populatedDeal(id) {
  return Deal.findById(id).populate(POPULATE);
}

async function ensureAssignees(clientId, managerId) {
  const [client, manager] = await Promise.all([
    User.findById(clientId),
    User.findById(managerId),
  ]);
  assert(client, 'Клиент не найден');
  assert(manager, 'Менеджер не найден');
  assert(client.role === 'client', 'В роли клиента должен быть пользователь с ролью client');
  assert(['agent', 'admin'].includes(manager.role), 'Менеджер должен иметь роль agent или admin');
}

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.user.role === 'client') filter.client = req.user._id;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.property) filter.property = req.query.property;

    const deals = await Deal.find(filter).populate(POPULATE).sort({ createdAt: -1 });
    res.json({ items: deals });
  })
);

router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор сделки');
    const deal = await populatedDeal(req.params.id);
    if (!deal) throw new HttpError(404, 'Сделка не найдена');
    assert(canAccessDeal(req.user, deal), 'Нет доступа к сделке', 403);
    res.json({ item: deal });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { propertyId, clientId, managerId, amount, commissionPercent, agreementDate, notes } = req.body;
    assert(isObjectId(propertyId), 'Выберите объект недвижимости');
    const property = await Property.findById(propertyId);
    if (!property) throw new HttpError(404, 'Объект не найден');
    assert(!['sold', 'rented'].includes(property.status), 'По объекту уже закрыта сделка', 409);

    const resolvedClient = req.user.role === 'client' ? req.user._id : clientId;
    let resolvedManager = managerId;
    if (!resolvedManager) {
      resolvedManager = property.agent || (['agent', 'admin'].includes(req.user.role) ? req.user._id : null);
    }
    if (!resolvedManager) {
      const fallback = await User.findOne({ role: { $in: ['agent', 'admin'] } });
      resolvedManager = fallback?._id;
    }
    assert(resolvedClient, 'Выберите клиента');
    assert(resolvedManager, 'Выберите менеджера');
    await ensureAssignees(resolvedClient, resolvedManager);

    const deal = await Deal.create({
      property: property._id,
      client: resolvedClient,
      manager: resolvedManager,
      amount: amount || property.price,
      commissionPercent: commissionPercent ?? 3,
      agreementDate: agreementDate || new Date(),
      notes: notes || '',
      status: req.body.status || 'new',
    });

    res.status(201).json({ item: await populatedDeal(deal._id) });
  })
);

router.put(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор сделки');
    const deal = await Deal.findById(req.params.id);
    if (!deal) throw new HttpError(404, 'Сделка не найдена');
    assert(canAccessDeal(req.user, deal), 'Нет доступа к сделке', 403);

    if (req.user.role === 'client') {
      const allowedClientFields = ['notes'];
      for (const key of Object.keys(req.body)) {
        assert(allowedClientFields.includes(key), 'Клиент может изменить только комментарий к сделке', 403);
      }
      deal.notes = req.body.notes ?? deal.notes;
      await deal.save();
      return res.json({ item: await populatedDeal(deal._id) });
    }

    const nextClient = req.body.clientId ?? req.body.client ?? deal.client;
    const nextManager = req.body.managerId ?? req.body.manager ?? deal.manager;
    if (req.body.clientId || req.body.client || req.body.managerId || req.body.manager) {
      await ensureAssignees(nextClient, nextManager);
      deal.client = nextClient;
      deal.manager = nextManager;
    }

    for (const field of ['amount', 'commissionPercent', 'notes', 'agreementDate', 'closingDate', 'status']) {
      if (req.body[field] !== undefined) deal[field] = req.body[field];
    }

    if (deal.status === 'closed') {
      assert(deal.closingDate || req.body.closingDate, 'Для закрытой сделки укажите дату закрытия');
      deal.closingDate = deal.closingDate || req.body.closingDate;
      await deal.validate();
      const property = await Property.findById(deal.property);
      if (property) {
        property.status = property.dealKind === 'sale' ? 'sold' : 'rented';
        await property.save();
      }
    }

    await deal.save();
    return res.json({ item: await populatedDeal(deal._id) });
  })
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin', 'agent'),
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор сделки');
    const deal = await Deal.findByIdAndDelete(req.params.id);
    if (!deal) throw new HttpError(404, 'Сделка не найдена');
    await Promise.all([
      DealDocument.deleteMany({ deal: deal._id }),
      LeasePayment.deleteMany({ deal: deal._id }),
    ]);
    res.status(204).end();
  })
);

module.exports = router;
