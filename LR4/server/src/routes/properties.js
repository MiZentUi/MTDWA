const express = require('express');
const Property = require('../models/Property');
const Deal = require('../models/Deal');
const { requireAuth, requireRole, optionalAuth } = require('../middleware/auth');
const { asyncHandler, assert, isObjectId, escapeRegex, HttpError } = require('../utils/http');

const router = express.Router();

const SORT_FIELDS = {
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  price: 'price',
  areaSqm: 'areaSqm',
  rooms: 'rooms',
  title: 'title',
  views: 'views',
};

function parseSort(value) {
  const raw = String(value || '-createdAt');
  const descending = raw.startsWith('-');
  const field = SORT_FIELDS[descending ? raw.slice(1) : raw];
  if (!field) return { createdAt: -1 };
  return { [field]: descending ? -1 : 1 };
}

function propertyPayload(body, user) {
  const allowed = [
    'title',
    'type',
    'dealKind',
    'status',
    'city',
    'address',
    'description',
    'rooms',
    'areaSqm',
    'price',
    'floor',
    'totalFloors',
    'yearBuilt',
    'ownerName',
    'ownerPhone',
    'amenities',
    'imageUrls',
    'featured',
    'agent',
  ];
  const payload = {};
  for (const key of allowed) {
    if (body[key] !== undefined) payload[key] = body[key];
  }
  if (!payload.agent && user?.role === 'agent') payload.agent = user._id;
  return payload;
}

router.get(
  '/meta',
  asyncHandler(async (_req, res) => {
    const [cities, amenities] = await Promise.all([
      Property.distinct('city'),
      Property.distinct('amenities'),
    ]);
    res.json({
      cities: cities.sort(),
      amenities: amenities.sort(),
      types: [
        { value: 'apartment', label: 'Квартира' },
        { value: 'house', label: 'Дом' },
        { value: 'office', label: 'Офис' },
        { value: 'commercial', label: 'Коммерческое помещение' },
      ],
    });
  })
);

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { q, type, dealKind, city, sort, page = 1, limit = 24, featured } = req.query;
    const filter = {};
    if (q) {
      const pattern = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ title: pattern }, { city: pattern }, { address: pattern }, { description: pattern }];
    }
    if (type) filter.type = type;
    if (dealKind) filter.dealKind = dealKind;
    if (city) filter.city = city;
    if (featured === 'true') filter.featured = true;

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(60, Math.max(1, Number(limit) || 24));

    const [items, total] = await Promise.all([
      Property.find(filter)
        .populate('agent', 'name email role')
        .sort(parseSort(sort))
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),
      Property.countDocuments(filter),
    ]);

    res.json({
      items,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize) || 1,
    });
  })
);

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор объекта');
    const property = await Property.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    ).populate('agent', 'name email role timezone');
    if (!property) throw new HttpError(404, 'Объект не найден');
    res.json({ item: property });
  })
);

router.post(
  '/',
  requireAuth,
  requireRole('admin', 'agent'),
  asyncHandler(async (req, res) => {
    const property = await Property.create(propertyPayload(req.body, req.user));
    res.status(201).json({ item: property });
  })
);

router.put(
  '/:id',
  requireAuth,
  requireRole('admin', 'agent'),
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор объекта');
    const property = await Property.findByIdAndUpdate(
      req.params.id,
      propertyPayload(req.body, req.user),
      { new: true, runValidators: true }
    );
    if (!property) throw new HttpError(404, 'Объект не найден');
    res.json({ item: property });
  })
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin', 'agent'),
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор объекта');
    const hasDeals = await Deal.exists({ property: req.params.id });
    assert(!hasDeals, 'Нельзя удалить объект, по которому есть сделки', 409);
    const property = await Property.findByIdAndDelete(req.params.id);
    if (!property) throw new HttpError(404, 'Объект не найден');
    res.status(204).end();
  })
);

module.exports = router;
