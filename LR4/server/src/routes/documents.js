const express = require('express');
const fs = require('fs');
const path = require('path');
const Deal = require('../models/Deal');
const DealDocument = require('../models/DealDocument');
const { requireAuth, canAccessDeal, requireRole } = require('../middleware/auth');
const { upload, uploadDir } = require('../middleware/upload');
const { asyncHandler, assert, isObjectId, HttpError } = require('../utils/http');

const router = express.Router();

async function dealForUser(dealId, user) {
  assert(isObjectId(dealId), 'Некорректный идентификатор сделки');
  const deal = await Deal.findById(dealId);
  if (!deal) throw new HttpError(404, 'Сделка не найдена');
  assert(canAccessDeal(user, deal), 'Нет доступа к сделке', 403);
  return deal;
}

router.get(
  '/deals/:dealId/documents',
  requireAuth,
  asyncHandler(async (req, res) => {
    await dealForUser(req.params.dealId, req.user);
    const items = await DealDocument.find({ deal: req.params.dealId })
      .populate('uploadedBy', 'name email role')
      .sort({ createdAt: -1 });
    res.json({ items });
  })
);

router.post(
  '/deals/:dealId/documents',
  requireAuth,
  upload.single('file'),
  asyncHandler(async (req, res) => {
    await dealForUser(req.params.dealId, req.user);
    assert(req.file, 'Выберите файл документа');
    const document = await DealDocument.create({
      deal: req.params.dealId,
      uploadedBy: req.user._id,
      title: req.body.title || req.file.originalname,
      type: req.body.type || 'other',
      comment: req.body.comment || '',
      fileName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });
    const populated = await document.populate('uploadedBy', 'name email role');
    res.status(201).json({ item: populated });
  })
);

router.get(
  '/documents/:id/download',
  requireAuth,
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор документа');
    const document = await DealDocument.findById(req.params.id);
    if (!document) throw new HttpError(404, 'Документ не найден');
    await dealForUser(document.deal, req.user);
    const absolute = path.join(uploadDir, document.storedName);
    if (!fs.existsSync(absolute)) throw new HttpError(404, 'Файл не найден на диске');
    res.download(absolute, document.fileName);
  })
);

router.patch(
  '/documents/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор документа');
    const document = await DealDocument.findById(req.params.id);
    if (!document) throw new HttpError(404, 'Документ не найден');
    await dealForUser(document.deal, req.user);
    assert(['verified', 'rejected', 'pending'].includes(req.body.status), 'Некорректный статус документа');
    assert(req.user.role !== 'client', 'Проверять документы может только сотрудник', 403);
    document.status = req.body.status;
    if (req.body.comment !== undefined) document.comment = req.body.comment;
    await document.save();
    res.json({ item: document });
  })
);

router.delete(
  '/documents/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assert(isObjectId(req.params.id), 'Некорректный идентификатор документа');
    const document = await DealDocument.findById(req.params.id);
    if (!document) throw new HttpError(404, 'Документ не найден');
    await dealForUser(document.deal, req.user);
    const isOwner = String(document.uploadedBy) === String(req.user._id);
    assert(isOwner || ['admin', 'agent'].includes(req.user.role), 'Нет прав на удаление документа', 403);
    await document.deleteOne();
    const absolute = path.join(uploadDir, document.storedName);
    if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
    res.status(204).end();
  })
);

module.exports = router;
