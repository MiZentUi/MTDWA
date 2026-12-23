const fs = require('fs');
const path = require('path');
const express = require('express');
const config = require('../config');
const Property = require('../models/Property');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, assert, isObjectId, HttpError } = require('../utils/http');

const router = express.Router();

const IMAGE_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};
const MAX_QUESTION_LENGTH = 600;
const MAX_CONTEXT_IMAGES = 2;
const MAX_CONTEXT_IMAGE_BYTES = 6 * 1024 * 1024;

function providerError(payload) {
  if (!payload) return '';
  if (Array.isArray(payload.errors) && payload.errors[0]?.message) return payload.errors[0].message;
  if (payload.error?.message) return payload.error.message;
  return '';
}

async function askAI(messages, maxTokens = config.ai.maxTokens) {
  assert(
    config.ai.baseUrl && config.ai.token,
    'AI-сервис не настроен. Заполните CLOUDFLARE_AI_BASE_URL и CLOUDFLARE_AI_API_TOKEN.',
    503
  );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.ai.timeoutMs);
  try {
    const response = await fetch(`${config.ai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.ai.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.ai.model,
        messages,
        max_tokens: maxTokens,
        temperature: 0.6,
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const detail = providerError(data);
      throw new HttpError(502, `AI-сервис вернул ошибку${detail ? `: ${detail}` : ''}`);
    }

    const choice = data?.choices?.[0];
    let content = choice?.message?.content;
    if (Array.isArray(content)) {
      content = content.map((part) => part.text || '').join(' ');
    }
    if (!content || !String(content).trim()) {
      throw new HttpError(502, 'AI-сервис вернул пустой ответ. Повторите запрос.');
    }
    return {
      text: String(content).trim(),
      model: data.model || config.ai.model,
      usage: data.usage || null,
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new HttpError(504, 'AI-сервис не ответил вовремя. Повторите запрос.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function imageRoots() {
  return [
    process.env.PROPERTY_IMAGES_DIR,
    path.resolve(__dirname, '../../../client/public/properties'),
    path.resolve(__dirname, '../../../client/dist/properties'),
    path.resolve(__dirname, '../../client-dist/properties'),
  ].filter(Boolean);
}

async function imageToDataUrl(imageUrl) {
  const value = String(imageUrl || '').trim();
  if (!value) return null;
  if (/^data:image\/(jpeg|png|webp);base64,/i.test(value)) return value;

  if (/^https?:\/\//i.test(value)) {
    try {
      const response = await fetch(value, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) return null;
      const mimeType = String(response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!IMAGE_MIME[`.${mimeType.split('/')[1]}`]) return null;
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length > MAX_CONTEXT_IMAGE_BYTES) return null;
      return `data:${mimeType};base64,${buffer.toString('base64')}`;
    } catch (_error) {
      return null;
    }
  }

  const fileName = path.basename(value.split(/[?#]/)[0]);
  const mimeType = IMAGE_MIME[path.extname(fileName).toLowerCase()];
  if (!mimeType) return null;

  for (const root of imageRoots()) {
    try {
      const fullPath = path.join(root, fileName);
      const stat = await fs.promises.stat(fullPath);
      if (!stat.isFile() || stat.size > MAX_CONTEXT_IMAGE_BYTES) continue;
      const buffer = await fs.promises.readFile(fullPath);
      return `data:${mimeType};base64,${buffer.toString('base64')}`;
    } catch (_error) {
      // Try the next known image directory.
    }
  }
  return null;
}

async function loadPropertyImages(property) {
  const unique = [...new Set((property.imageUrls || []).filter(Boolean))].slice(0, MAX_CONTEXT_IMAGES);
  const loaded = await Promise.all(unique.map(imageToDataUrl));
  return loaded.filter(Boolean);
}

function propertyFacts(body, includeDescription = false) {
  const typeLabels = {
    apartment: 'квартира',
    house: 'дом',
    office: 'офис',
    commercial: 'коммерческое помещение',
  };
  const statusLabels = {
    available: 'доступен',
    reserved: 'зарезервирован',
    sold: 'продан',
    rented: 'сдан',
  };
  const lines = [];
  if (body.title) lines.push(`Название: ${body.title}`);
  if (body.type) lines.push(`Тип: ${typeLabels[body.type] || body.type}`);
  if (body.dealKind) lines.push(`Сделка: ${body.dealKind === 'rent' ? 'аренда' : 'продажа'}`);
  if (body.status) lines.push(`Статус: ${statusLabels[body.status] || body.status}`);
  if (body.city) lines.push(`Город: ${body.city}`);
  if (body.address) lines.push(`Адрес: ${body.address}`);
  if (body.rooms) lines.push(`Комнат: ${body.rooms}`);
  if (body.areaSqm) lines.push(`Площадь: ${body.areaSqm} м²`);
  if (body.floor) lines.push(`Этаж: ${body.floor}${body.totalFloors ? ` из ${body.totalFloors}` : ''}`);
  if (body.yearBuilt) lines.push(`Год постройки: ${body.yearBuilt}`);
  if (body.price) lines.push(`Цена: ${Number(body.price).toLocaleString('ru-RU')} BYN`);
  if (body.pricePerSqm) lines.push(`Цена за м²: ${Number(body.pricePerSqm).toLocaleString('ru-RU')} BYN`);
  if (Array.isArray(body.amenities) && body.amenities.length) {
    lines.push(`Особенности: ${body.amenities.join(', ')}`);
  }
  if (includeDescription && body.description) {
    lines.push(`Описание: ${body.description}`);
  }
  return lines.join('\n');
}

router.get('/health', requireAuth, (req, res) => {
  res.json({
    configured: Boolean(config.ai.baseUrl && config.ai.token),
    model: config.ai.model,
    maxTokens: config.ai.maxTokens,
  });
});

router.post(
  '/describe',
  requireAuth,
  asyncHandler(async (req, res) => {
    const facts = propertyFacts(req.body);
    assert(facts.length > 0, 'Передайте характеристики объекта');
    const result = await askAI([
      {
        role: 'system',
        content:
          'Ты профессиональный копирайтер агентства недвижимости. Пиши на русском языке, уверенно, без выдуманных фактов и без markdown.',
      },
      {
        role: 'user',
        content:
          `Составь продающее описание объекта недвижимости объёмом 120–180 слов. ` +
          `Используй только переданные факты. Сделай акцент на образе жизни и выгодах, но не придумывай инфраструктуру.\n\n${facts}`,
      },
    ]);
    res.json(result);
  })
);

router.post(
  '/property-question',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { propertyId } = req.body;
    const question = String(req.body.question || '').trim();
    assert(isObjectId(propertyId), 'Некорректный идентификатор объекта');
    assert(question.length >= 3, 'Введите вопрос об объекте (минимум 3 символа)');
    assert(
      question.length <= MAX_QUESTION_LENGTH,
      `Вопрос не должен превышать ${MAX_QUESTION_LENGTH} символов`
    );

    const property = await Property.findById(propertyId);
    if (!property) throw new HttpError(404, 'Объект не найден');

    const facts = propertyFacts(property.toObject(), true);
    const images = await loadPropertyImages(property);
    let prompt =
      `Вопрос клиента: ${question}\n\n` +
      `Данные объекта:\n${facts}\n\n` +
      'Ответь на вопрос клиента, используя только эти сведения и приложенные фотографии. ' +
      'Если на фотографиях видно состояние, отделку или планировку, обязательно учти это. ' +
      'Не придумывай инфраструктуру, цены и характеристики, которых нет в данных. ' +
      'Если вопрос не относится к объекту, вежливо предложи задать вопрос о недвижимости.';
    if (!images.length) {
      prompt += '\n\nФотографии объекта сейчас недоступны, поэтому опирайся только на параметры.';
    }

    const userContent = images.length
      ? [
          { type: 'text', text: prompt },
          ...images.map((url) => ({ type: 'image_url', image_url: { url } })),
        ]
      : prompt;

    const result = await askAI(
      [
        {
          role: 'system',
          content:
            'Ты AI-консультант агентства недвижимости Realty. Отвечай на русском языке кратко, уверенно и по делу. ' +
            'Не используй markdown. Не выдумывай факты. Объём ответа — 2–5 предложений.',
        },
        { role: 'user', content: userContent },
      ],
      700
    );

    res.json({ ...result, imagesUsed: images.length });
  })
);

router.post(
  '/analyze-photo',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { image, context = '' } = req.body;
    assert(typeof image === 'string', 'Передайте изображение в формате data URL');
    const match = image.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/);
    assert(match, 'Поддерживаются изображения JPEG, PNG или WEBP');
    const bytes = Buffer.byteLength(match[2].replace(/\s/g, ''), 'base64');
    assert(bytes <= 6 * 1024 * 1024, 'Изображение должно быть не больше 6 МБ');

    const result = await askAI([
      {
        role: 'system',
        content:
          'Ты эксперт по недвижимости и визуальной оценке помещений. Отвечай на русском языке кратко и по делу, без markdown.',
      },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text:
              `Проанализируй фотографию объекта недвижимости. Опиши видимые материалы, освещение, состояние ремонта, мебель и возможные недостатки. ` +
              `Не придумывай то, чего не видно. В конце добавь отдельную строку строго в формате: "Состояние: отличное", "Состояние: хорошее", "Состояние: удовлетворительное" или "Состояние: требует ремонта". ` +
              `Объём — 3–5 предложений.${context ? `\nКонтекст: ${context}` : ''}`,
          },
          { type: 'image_url', image_url: { url: image } },
        ],
      },
    ]);
    res.json(result);
  })
);

module.exports = router;
