const express = require('express');
const Deal = require('../models/Deal');
const LeasePayment = require('../models/LeasePayment');
const { requireAuth, canAccessDeal } = require('../middleware/auth');
const { asyncHandler, assert, isObjectId, HttpError } = require('../utils/http');

const router = express.Router();

async function accessibleDeal(dealId, user) {
  assert(isObjectId(dealId), 'Некорректный идентификатор сделки');
  const deal = await Deal.findById(dealId).populate('property', 'title dealKind');
  if (!deal) throw new HttpError(404, 'Сделка не найдена');
  assert(canAccessDeal(user, deal), 'Нет доступа к сделке', 403);
  assert(deal.property?.dealKind === 'rent', 'Платежи ведутся только по сделкам аренды');
  return deal;
}

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    let deals = [];
    if (req.user.role === 'client') {
      deals = await Deal.find({ client: req.user._id }).select('_id');
    } else {
      deals = await Deal.find().select('_id');
    }
    const items = await LeasePayment.find({ deal: { $in: deals.map((deal) => deal._id) } })
      .populate({
        path: 'deal',
        populate: [
          { path: 'property', select: 'title city address' },
          { path: 'client', select: 'name email' },
        ],
      })
      .sort({ dueDate: 1 });
    res.json({ items });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { dealId, dueDate, amount, note } = req.body;
    await accessibleDeal(dealId, req.user);
    assert(dueDate, 'Укажите дату платежа');
    assert(Number(amount) > 0, 'Сумма платежа должна быть положительной');
    const payment = await LeasePayment.create({
      deal: dealId,
      dueDate,
      amount,
      note: note || '',
      createdBy: req.user._id,
    });
    res.status(201).json({ item: payment });
  })
);

router.patch(
  '/:id/pay',
  requireAuth,
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор платежа');
    const payment = await LeasePayment.findById(req.params.id);
    if (!payment) throw new HttpError(404, 'Платёж не найден');
    await accessibleDeal(payment.deal, req.user);
    payment.paid = true;
    payment.paidAt = new Date();
    await payment.save();
    res.json({ item: payment });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор платежа');
    const payment = await LeasePayment.findById(req.params.id);
    if (!payment) throw new HttpError(404, 'Платёж не найден');
    await accessibleDeal(payment.deal, req.user);
    await payment.deleteOne();
    res.status(204).end();
  })
);

module.exports = router;
