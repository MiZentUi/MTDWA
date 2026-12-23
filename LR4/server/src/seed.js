const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('./config');
const { connectDatabase } = require('./db');
const User = require('./models/User');
const Property = require('./models/Property');
const Deal = require('./models/Deal');
const DealDocument = require('./models/DealDocument');
const LeasePayment = require('./models/LeasePayment');
const Viewing = require('./models/Viewing');

const uploadDir = path.resolve(__dirname, '../uploads');

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

const propertySeeds = [
  {
    title: 'Светлая квартира у парка Победы',
    type: 'apartment',
    dealKind: 'sale',
    status: 'available',
    city: 'Минск',
    address: 'пр-т Машерова, 25',
    description:
      'Просторная квартира с панорамными окнами и видом на парк. Продуманная планировка, качественная отделка, тёплые полы и места для хранения. Развитая инфраструктура и удобный транспорт рядом.',
    rooms: 3,
    areaSqm: 78,
    price: 259000,
    floor: 9,
    totalFloors: 16,
    yearBuilt: 2017,
    ownerName: 'Ирина Ковалёва',
    ownerPhone: '+375 (29) 111-22-33',
    amenities: ['Балкон', 'Тёплый пол', 'Подземный паркинг', 'Лифт'],
    imageUrls: ['/properties/p1.jpg', '/properties/p3.jpg', '/properties/p15.jpg'],
    featured: true,
  },
  {
    title: 'Двухкомнатная квартира в центре',
    type: 'apartment',
    dealKind: 'rent',
    status: 'available',
    city: 'Минск',
    address: 'ул. Зыбицкая, 8',
    description:
      'Стихотворная квартира в историческом центре. Высокие потолки, большие окна и современная кухня. В пешей доступности набережная, кафе и офисы. Подходит для пары или командированного специалиста.',
    rooms: 2,
    areaSqm: 54,
    price: 1450,
    floor: 3,
    totalFloors: 5,
    yearBuilt: 1948,
    ownerName: 'Павел Мельник',
    ownerPhone: '+375 (29) 222-33-44',
    amenities: ['Мебель', 'Стиральная машина', 'Интернет', 'Центр города'],
    imageUrls: ['/properties/p13.jpg', '/properties/p14.jpg', '/properties/p6.jpg'],
    featured: true,
  },
  {
    title: 'Загородный дом с террасой',
    type: 'house',
    dealKind: 'sale',
    status: 'available',
    city: 'Минский район',
    address: 'Дзержинский с/с, ул. Сосновая, 14',
    description:
      'Современный дом в окружении соснового леса. Терраса, панорамное остекление и участок 12 соток. На первом этаже просторная кухня-гостиная, на втором — три спальни и кабинет.',
    rooms: 5,
    areaSqm: 164,
    price: 398000,
    floor: 2,
    totalFloors: 2,
    yearBuilt: 2021,
    ownerName: 'Андрей Савич',
    ownerPhone: '+375 (33) 333-44-55',
    amenities: ['Терраса', 'Участок 12 соток', 'Гараж', 'Камин'],
    imageUrls: ['/properties/p2.jpg', '/properties/p4.jpg', '/properties/p5.jpg'],
    featured: true,
  },
  {
    title: 'Офис open space в бизнес-центре',
    type: 'office',
    dealKind: 'rent',
    status: 'available',
    city: 'Минск',
    address: 'ул. Кальварийская, 17',
    description:
      'Готовый офис с ремонтом и мебелью в современном бизнес-центре. Панорамные окна, переговорная комната, серверная и охраняемая парковка. Включены коммунальные услуги и интернет.',
    rooms: 4,
    areaSqm: 96,
    price: 2900,
    floor: 6,
    totalFloors: 11,
    yearBuilt: 2019,
    ownerName: 'ООО «Кальвария Плаза»',
    ownerPhone: '+375 (17) 555-66-77',
    amenities: ['Охрана', 'Паркинг', 'Мебель', 'Переговорная'],
    imageUrls: ['/properties/p7.jpg', '/properties/p8.jpg', '/properties/p9.jpg'],
    featured: false,
  },
  {
    title: 'Студия с дизайнерским ремонтом',
    type: 'apartment',
    dealKind: 'rent',
    status: 'available',
    city: 'Гомель',
    address: 'ул. Советская, 40',
    description:
      'Компактная студия в новом доме с продуманным пространством. Встроенная техника, место для работы и большой балкон. Развитая инфраструктура и парк рядом.',
    rooms: 1,
    areaSqm: 32,
    price: 720,
    floor: 5,
    totalFloors: 9,
    yearBuilt: 2022,
    ownerName: 'Елена Дрозд',
    ownerPhone: '+375 (29) 444-55-66',
    amenities: ['Мебель', 'Балкон', 'Техника', 'Новый дом'],
    imageUrls: ['/properties/p10.jpg', '/properties/p11.jpg', '/properties/p12.jpg'],
    featured: false,
  },
  {
    title: 'Апартаменты с видом на реку',
    type: 'apartment',
    dealKind: 'sale',
    status: 'available',
    city: 'Витебск',
    address: 'ул. Ильинского, 52',
    description:
      'Светлые апартаменты с потрясающим видом на реку и мост. Большая гостиная, две спальни и гардеробная. Дом с консьержем, закрытым двором и детской площадкой.',
    rooms: 3,
    areaSqm: 86,
    price: 184000,
    floor: 12,
    totalFloors: 17,
    yearBuilt: 2018,
    ownerName: 'Светлана Рыбак',
    ownerPhone: '+375 (33) 777-88-99',
    amenities: ['Вид на реку', 'Гардеробная', 'Консьерж', 'Детская площадка'],
    imageUrls: ['/properties/p16.jpg', '/properties/p17.jpg', '/properties/p18.jpg'],
    featured: true,
  },
  {
    title: 'Трёхкомнатная квартира в тихом районе',
    type: 'apartment',
    dealKind: 'sale',
    status: 'available',
    city: 'Гродно',
    address: 'ул. Горького, 61',
    description:
      'Уютная квартира с раздельными комнатами и большим балконом. Рядом школа, детский сад и лесопарк. Окна выходят во двор, поэтому в комнатах тихо даже днём.',
    rooms: 3,
    areaSqm: 72,
    price: 138000,
    floor: 4,
    totalFloors: 9,
    yearBuilt: 2005,
    ownerName: 'Татьяна Гурская',
    ownerPhone: '+375 (29) 555-66-77',
    amenities: ['Балкон', 'Школа рядом', 'Тихий двор', 'Кладовая'],
    imageUrls: ['/properties/p11.jpg', '/properties/p13.jpg', '/properties/p14.jpg'],
    featured: false,
  },
  {
    title: 'Коммерческое помещение на первой линии',
    type: 'commercial',
    dealKind: 'rent',
    status: 'available',
    city: 'Брест',
    address: 'ул. Советская, 12',
    description:
      'Витринное помещение с отдельным входом в центре города. Большой пешеходный поток, доступность для разгрузки и место под вывеску. Подойдёт под кафе, шоурум или клинику.',
    rooms: 2,
    areaSqm: 68,
    price: 2100,
    floor: 1,
    totalFloors: 4,
    yearBuilt: 1960,
    ownerName: 'ИП Литвин',
    ownerPhone: '+375 (16) 222-33-44',
    amenities: ['Отдельный вход', 'Витрина', 'Первая линия', 'Парковка'],
    imageUrls: ['/properties/p8.jpg', '/properties/p9.jpg', '/properties/p1.jpg'],
    featured: false,
  },
  {
    title: 'Пентхаус с собственной террасой',
    type: 'apartment',
    dealKind: 'sale',
    status: 'available',
    city: 'Минск',
    address: 'ул. Богдановича, 155',
    description:
      'Редкий пентхаус с террасой 40 м² и панорамным видом на город. Двухуровневая планировка, камин и отдельная гардеробная. Два парковочных места в подземном гараже.',
    rooms: 4,
    areaSqm: 142,
    price: 620000,
    floor: 20,
    totalFloors: 20,
    yearBuilt: 2020,
    ownerName: 'Дмитрий Лебедев',
    ownerPhone: '+375 (29) 888-99-00',
    amenities: ['Терраса', 'Панорамный вид', 'Камин', '2 парковки'],
    imageUrls: ['/properties/p5.jpg', '/properties/p15.jpg', '/properties/p3.jpg'],
    featured: true,
  },
  {
    title: 'Квартира рядом с метро',
    type: 'apartment',
    dealKind: 'rent',
    status: 'available',
    city: 'Минск',
    address: 'ул. Кульман, 22',
    description:
      'Практичная квартира для долгосрочной аренды. Новая мебель, бытовая техника и быстрый доступ к метро. Дом с закрытым двором и видеонаблюдением.',
    rooms: 1,
    areaSqm: 38,
    price: 950,
    floor: 7,
    totalFloors: 10,
    yearBuilt: 2012,
    ownerName: 'Ольга Панова',
    ownerPhone: '+375 (44) 123-45-67',
    amenities: ['Метро рядом', 'Мебель', 'Закрытый двор', 'Видеонаблюдение'],
    imageUrls: ['/properties/p12.jpg', '/properties/p14.jpg', '/properties/p16.jpg'],
    featured: false,
  },
  {
    title: 'Дом для большой семьи',
    type: 'house',
    dealKind: 'sale',
    status: 'available',
    city: 'Могилёв',
    address: 'ул. Ярославская, 8',
    description:
      'Просторный дом с участком 15 соток, гаражом и зоной барбекю. Четыре спальни, большая кухня и отдельная прачечная. В шаговой доступности школа и магазины.',
    rooms: 6,
    areaSqm: 210,
    price: 215000,
    floor: 2,
    totalFloors: 2,
    yearBuilt: 2015,
    ownerName: 'Сергей Мороз',
    ownerPhone: '+375 (33) 456-78-90',
    amenities: ['Участок 15 соток', 'Гараж', 'Барбекю', 'Прачечная'],
    imageUrls: ['/properties/p4.jpg', '/properties/p2.jpg', '/properties/p17.jpg'],
    featured: false,
  },
  {
    title: 'Аренда офиса в коворкинге',
    type: 'office',
    dealKind: 'rent',
    status: 'available',
    city: 'Гомель',
    address: 'ул. Хатаевича, 11',
    description:
      'Гибкий формат аренды рабочих мест в коворкинге. В стоимость входят интернет, уборка, кофе и переговорные комнаты. Подходит небольшой команде или ИП.',
    rooms: 2,
    areaSqm: 44,
    price: 1100,
    floor: 3,
    totalFloors: 7,
    yearBuilt: 2021,
    ownerName: 'ООО «Хаб Гомель»',
    ownerPhone: '+375 (23) 777-88-99',
    amenities: ['Коворкинг', 'Интернет', 'Переговорные', 'Кофе'],
    imageUrls: ['/properties/p9.jpg', '/properties/p7.jpg', '/properties/p10.jpg'],
    featured: false,
  },
];

async function createSeedDocument(dealId, userId, payload) {
  const fileName = payload.fileName;
  const storedName = `${Date.now()}-seed-${Math.random().toString(36).slice(2)}.txt`;
  const content =
    `Документ: ${payload.title}\n` +
    `Тип: ${payload.type}\n` +
    `Сделка: ${dealId}\n` +
    `Создан: ${new Date().toISOString()}\n\n` +
    'Демонстрационный документ, созданный при наполнении базы.\n';
  fs.mkdirSync(uploadDir, { recursive: true });
  fs.writeFileSync(path.join(uploadDir, storedName), content, 'utf8');
  return DealDocument.create({
    deal: dealId,
    uploadedBy: userId,
    title: payload.title,
    type: payload.type,
    status: payload.status || 'verified',
    fileName,
    storedName,
    mimeType: 'text/plain',
    size: Buffer.byteLength(content),
    comment: payload.comment || '',
  });
}

async function seedDatabase({ force = false } = {}) {
  const existing = await Property.countDocuments();
  if (existing > 0 && !force) {
    console.log('[seed] database already contains properties, skipping');
    return false;
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Property.deleteMany({}),
      Deal.deleteMany({}),
      DealDocument.deleteMany({}),
      LeasePayment.deleteMany({}),
      Viewing.deleteMany({}),
    ]);
  }

  const [admin, agent, agent2, client, client2] = await User.create([
    {
      name: 'Администратор',
      email: 'admin@realty.local',
      passwordHash: 'Admin12345!',
      role: 'admin',
      timezone: 'Europe/Minsk',
      phone: '+375 (29) 000-00-01',
    },
    {
      name: 'Анна Агентова',
      email: 'agent@realty.local',
      passwordHash: 'Agent12345!',
      role: 'agent',
      timezone: 'Europe/Minsk',
      phone: '+375 (29) 000-00-02',
    },
    {
      name: 'Виктор Риелторов',
      email: 'agent2@realty.local',
      passwordHash: 'Agent12345!',
      role: 'agent',
      timezone: 'Europe/Berlin',
      phone: '+49 30 1234567',
    },
    {
      name: 'Иван Клиентов',
      email: 'client@realty.local',
      passwordHash: 'Client12345!',
      role: 'client',
      timezone: 'Europe/Minsk',
      phone: '+375 (29) 000-00-03',
    },
    {
      name: 'Мария Покупаева',
      email: 'client2@realty.local',
      passwordHash: 'Client12345!',
      role: 'client',
      timezone: 'Asia/Almaty',
      phone: '+7 701 123 45 67',
    },
  ]);

  const properties = await Property.create(
    propertySeeds.map((item, index) => ({
      ...item,
      agent: index % 2 === 0 ? agent._id : agent2._id,
    }))
  );

  const rentProperties = properties.filter((item) => item.dealKind === 'rent');
  const saleProperties = properties.filter((item) => item.dealKind === 'sale');

  const deals = await Deal.create([
    {
      property: rentProperties[0]._id,
      client: client._id,
      manager: agent._id,
      status: 'documents',
      amount: rentProperties[0].price,
      commissionPercent: 50,
      agreementDate: daysFromNow(-20),
      notes: 'Клиент готов заключить договор после проверки документов.',
    },
    {
      property: saleProperties[0]._id,
      client: client._id,
      manager: agent._id,
      status: 'new',
      amount: saleProperties[0].price,
      commissionPercent: 3,
      agreementDate: daysFromNow(-3),
      notes: 'Первичная консультация проведена, ждём решение клиента.',
    },
    {
      property: rentProperties[1]._id,
      client: client2._id,
      manager: agent2._id,
      status: 'registered',
      amount: rentProperties[1].price,
      commissionPercent: 50,
      agreementDate: daysFromNow(-45),
      notes: 'Договор зарегистрирован, следующий платёж через несколько дней.',
    },
    {
      property: saleProperties[1]._id,
      client: client2._id,
      manager: agent._id,
      status: 'closed',
      amount: saleProperties[1].price,
      commissionPercent: 2.5,
      agreementDate: daysFromNow(-90),
      closingDate: daysFromNow(-10),
      notes: 'Сделка закрыта, комиссия рассчитана.',
    },
    {
      property: rentProperties[2]._id,
      client: client._id,
      manager: agent2._id,
      status: 'signed',
      amount: rentProperties[2].price,
      commissionPercent: 50,
      agreementDate: daysFromNow(-8),
      notes: 'Документы подписаны, ожидается регистрация.',
    },
  ]);

  const closedProperty = saleProperties[1];
  closedProperty.status = 'sold';
  await closedProperty.save();

  await Promise.all([
    createSeedDocument(deals[0]._id, client._id, {
      title: 'Договор аренды',
      type: 'contract',
      fileName: 'dogovor-arendy.txt',
      status: 'verified',
    }),
    createSeedDocument(deals[0]._id, client._id, {
      title: 'Паспорт клиента',
      type: 'passport',
      fileName: 'pasport.txt',
      status: 'pending',
    }),
    createSeedDocument(deals[1]._id, agent._id, {
      title: 'Соглашение о намерениях',
      type: 'contract',
      fileName: 'soglashenie.txt',
      status: 'pending',
      comment: 'Ожидает подписи второй стороны.',
    }),
    createSeedDocument(deals[2]._id, agent2._id, {
      title: 'Акт приёма-передачи',
      type: 'act',
      fileName: 'akt-priema.txt',
      status: 'verified',
    }),
    createSeedDocument(deals[3]._id, agent._id, {
      title: 'Договор купли-продажи',
      type: 'contract',
      fileName: 'dogovor-kupli-prodazhi.txt',
      status: 'verified',
    }),
  ]);

  await LeasePayment.create([
    {
      deal: deals[0]._id,
      dueDate: daysFromNow(-12),
      amount: rentProperties[0].price,
      paid: false,
      note: 'Первый месячный платёж',
      createdBy: agent._id,
    },
    {
      deal: deals[0]._id,
      dueDate: daysFromNow(18),
      amount: rentProperties[0].price,
      paid: false,
      note: 'Следующий месячный платёж',
      createdBy: agent._id,
    },
    {
      deal: deals[2]._id,
      dueDate: daysFromNow(-40),
      amount: rentProperties[1].price,
      paid: true,
      paidAt: daysFromNow(-41),
      note: 'Оплачено вовремя',
      createdBy: agent2._id,
    },
    {
      deal: deals[2]._id,
      dueDate: daysFromNow(3),
      amount: rentProperties[1].price,
      paid: false,
      note: 'Платёж за следующий период',
      createdBy: agent2._id,
    },
    {
      deal: deals[4]._id,
      dueDate: daysFromNow(-5),
      amount: rentProperties[2].price,
      paid: false,
      note: 'Требуется напоминание клиенту',
      createdBy: agent2._id,
    },
  ]);

  await Viewing.create([
    {
      property: saleProperties[0]._id,
      client: client._id,
      scheduledAt: daysFromNow(2),
      status: 'confirmed',
      note: 'Показать паркинг и кладовую.',
    },
    {
      property: rentProperties[2]._id,
      client: client2._id,
      scheduledAt: daysFromNow(5),
      status: 'requested',
      note: 'Клиент приедет с супругом.',
    },
    {
      property: saleProperties[3]._id,
      client: client._id,
      scheduledAt: daysFromNow(9),
      status: 'requested',
      note: '',
    },
  ]);

  console.log(`[seed] created ${properties.length} properties, ${deals.length} deals and demo accounts`);
  console.log('[seed] admin@realty.local / Admin12345!');
  console.log('[seed] agent@realty.local / Agent12345!');
  console.log('[seed] client@realty.local / Client12345!');
  return true;
}

module.exports = { seedDatabase };

if (require.main === module) {
  (async () => {
    try {
      await connectDatabase(config.mongoUri);
      await seedDatabase({ force: process.argv.includes('--force') });
      await mongoose.disconnect();
      process.exit(0);
    } catch (error) {
      console.error('[seed] failed', error);
      process.exit(1);
    }
  })();
}
