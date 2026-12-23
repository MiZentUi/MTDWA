const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Realty API',
    version: '1.0.0',
    description:
      'REST API агентства недвижимости: каталог объектов, сделки, документы, платежи, просмотры, AI-помощник и аутентификация.',
  },
  servers: [{ url: '/api', description: 'Текущий сервер' }],
  tags: [
    { name: 'Auth', description: 'Регистрация, вход и профиль' },
    { name: 'Properties', description: 'Каталог недвижимости' },
    { name: 'Deals', description: 'Сделки' },
    { name: 'Documents', description: 'Документы сделок' },
    { name: 'Payments', description: 'Платежи по аренде' },
    { name: 'Viewings', description: 'Заявки на просмотр' },
    { name: 'AI', description: 'AI-описание, вопросы по объекту и анализ фотографий' },
    { name: 'Users', description: 'Пользователи' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: { message: { type: 'string' } },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['admin', 'agent', 'client'] },
          timezone: { type: 'string', example: 'Europe/Minsk' },
          phone: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          token: { type: 'string' },
          user: { $ref: '#/components/schemas/User' },
        },
      },
      Property: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          title: { type: 'string' },
          type: { type: 'string', enum: ['apartment', 'house', 'office', 'commercial'] },
          dealKind: { type: 'string', enum: ['sale', 'rent'] },
          status: { type: 'string', enum: ['available', 'reserved', 'sold', 'rented'] },
          city: { type: 'string' },
          address: { type: 'string' },
          description: { type: 'string' },
          rooms: { type: 'number' },
          areaSqm: { type: 'number' },
          price: { type: 'number' },
          pricePerSqm: { type: 'number', readOnly: true },
          floor: { type: 'number' },
          totalFloors: { type: 'number' },
          yearBuilt: { type: 'number' },
          ownerName: { type: 'string' },
          ownerPhone: { type: 'string' },
          amenities: { type: 'array', items: { type: 'string' } },
          imageUrls: { type: 'array', items: { type: 'string' } },
          featured: { type: 'boolean' },
          views: { type: 'number' },
          agent: { $ref: '#/components/schemas/User' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      PropertyInput: {
        type: 'object',
        required: ['title', 'type', 'dealKind', 'city', 'address', 'description', 'rooms', 'areaSqm', 'price'],
        properties: {
          title: { type: 'string', example: 'Светлая квартира у парка' },
          type: { type: 'string', enum: ['apartment', 'house', 'office', 'commercial'] },
          dealKind: { type: 'string', enum: ['sale', 'rent'] },
          status: { type: 'string', enum: ['available', 'reserved', 'sold', 'rented'] },
          city: { type: 'string', example: 'Минск' },
          address: { type: 'string', example: 'ул. Лесная, 12' },
          description: { type: 'string', minLength: 20 },
          rooms: { type: 'number', minimum: 1 },
          areaSqm: { type: 'number', minimum: 10 },
          price: { type: 'number', minimum: 1 },
          floor: { type: 'number' },
          totalFloors: { type: 'number' },
          yearBuilt: { type: 'number' },
          ownerName: { type: 'string' },
          ownerPhone: { type: 'string' },
          amenities: { type: 'array', items: { type: 'string' } },
          imageUrls: { type: 'array', items: { type: 'string' } },
          featured: { type: 'boolean' },
          agent: { type: 'string' },
        },
      },
      Deal: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          property: { $ref: '#/components/schemas/Property' },
          client: { $ref: '#/components/schemas/User' },
          manager: { $ref: '#/components/schemas/User' },
          status: {
            type: 'string',
            enum: ['new', 'documents', 'signed', 'registered', 'closed', 'cancelled'],
          },
          amount: { type: 'number' },
          commissionPercent: { type: 'number' },
          commissionAmount: { type: 'number', readOnly: true },
          agreementDate: { type: 'string', format: 'date-time' },
          closingDate: { type: 'string', format: 'date-time', nullable: true },
          notes: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      DealDocument: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          deal: { type: 'string' },
          uploadedBy: { $ref: '#/components/schemas/User' },
          title: { type: 'string' },
          type: { type: 'string', enum: ['contract', 'act', 'passport', 'other'] },
          status: { type: 'string', enum: ['pending', 'verified', 'rejected'] },
          fileName: { type: 'string' },
          mimeType: { type: 'string' },
          size: { type: 'number' },
          downloadUrl: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Payment: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          deal: { $ref: '#/components/schemas/Deal' },
          dueDate: { type: 'string', format: 'date-time' },
          amount: { type: 'number' },
          paid: { type: 'boolean' },
          paidAt: { type: 'string', format: 'date-time', nullable: true },
          isOverdue: { type: 'boolean', readOnly: true },
          note: { type: 'string' },
        },
      },
      Viewing: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          property: { $ref: '#/components/schemas/Property' },
          client: { $ref: '#/components/schemas/User' },
          scheduledAt: { type: 'string', format: 'date-time' },
          status: { type: 'string', enum: ['requested', 'confirmed', 'cancelled'] },
          note: { type: 'string' },
        },
      },
      AIResult: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          model: { type: 'string' },
          usage: { type: 'object', nullable: true },
          imagesUsed: { type: 'integer', description: 'Сколько фотографий объекта передано в AI' },
        },
      },
    },
    parameters: {
      IdPath: {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string' },
      },
      DealIdPath: {
        name: 'dealId',
        in: 'path',
        required: true,
        schema: { type: 'string' },
      },
      Search: {
        name: 'q',
        in: 'query',
        schema: { type: 'string' },
        description: 'Поиск по названию, городу, адресу и описанию',
      },
      Sort: {
        name: 'sort',
        in: 'query',
        schema: { type: 'string', example: '-createdAt' },
        description: 'Поле сортировки. Префикс - означает убывание: price, -price, areaSqm, rooms, title, createdAt, updatedAt, views',
      },
    },
    responses: {
      Unauthorized: {
        description: 'Требуется авторизация',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      Forbidden: {
        description: 'Недостаточно прав',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      NotFound: {
        description: 'Не найдено',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      ValidationError: {
        description: 'Ошибка валидации',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Регистрация клиента',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password', 'passwordConfirm'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  passwordConfirm: { type: 'string' },
                  phone: { type: 'string' },
                  timezone: { type: 'string', example: 'Europe/Minsk' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Пользователь создан',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          409: { description: 'Email уже занят' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Вход по email и паролю',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Токен и профиль',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Текущий пользователь',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Профиль',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { user: { $ref: '#/components/schemas/User' } },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      patch: {
        tags: ['Auth'],
        summary: 'Обновить имя, телефон или часовой пояс',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  phone: { type: 'string' },
                  timezone: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Обновлённый профиль' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/auth/providers': {
      get: {
        tags: ['Auth'],
        summary: 'Доступные внешние провайдеры входа',
        responses: {
          200: {
            description: 'Настройки провайдеров',
            content: {
              'application/json': {
                schema: { type: 'object', properties: { google: { type: 'boolean' } } },
              },
            },
          },
        },
      },
    },
    '/auth/google': {
      get: {
        tags: ['Auth'],
        summary: 'Начать вход через Google',
        responses: {
          302: { description: 'Редирект на Google' },
          503: { description: 'Google OAuth не настроен' },
        },
      },
    },
    '/auth/google/callback': {
      get: {
        tags: ['Auth'],
        summary: 'Callback Google OAuth',
        parameters: [
          { name: 'code', in: 'query', schema: { type: 'string' } },
          { name: 'state', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 302: { description: 'Редирект на клиент с токеном' } },
      },
    },
    '/users': {
      get: {
        tags: ['Users'],
        summary: 'Список пользователей (для сотрудников)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'role',
            in: 'query',
            schema: { type: 'string', enum: ['admin', 'agent', 'client'] },
          },
        ],
        responses: {
          200: {
            description: 'Пользователи',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    users: { type: 'array', items: { $ref: '#/components/schemas/User' } },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/properties': {
      get: {
        tags: ['Properties'],
        summary: 'Каталог с поиском и сортировкой',
        parameters: [
          { $ref: '#/components/parameters/Search' },
          { $ref: '#/components/parameters/Sort' },
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['apartment', 'house', 'office', 'commercial'] } },
          { name: 'dealKind', in: 'query', schema: { type: 'string', enum: ['sale', 'rent'] } },
          { name: 'city', in: 'query', schema: { type: 'string' } },
          { name: 'featured', in: 'query', schema: { type: 'string', enum: ['true'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 60, default: 24 } },
        ],
        responses: {
          200: {
            description: 'Список объектов',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: { type: 'array', items: { $ref: '#/components/schemas/Property' } },
                    total: { type: 'integer' },
                    page: { type: 'integer' },
                    pages: { type: 'integer' },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Properties'],
        summary: 'Создать объект (agent/admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/PropertyInput' } } },
        },
        responses: {
          201: { description: 'Созданный объект' },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/properties/meta': {
      get: {
        tags: ['Properties'],
        summary: 'Города, удобства и типы для фильтров',
        responses: { 200: { description: 'Справочники' } },
      },
    },
    '/properties/{id}': {
      get: {
        tags: ['Properties'],
        summary: 'Объект по идентификатору',
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        responses: {
          200: {
            description: 'Объект',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { item: { $ref: '#/components/schemas/Property' } },
                },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Properties'],
        summary: 'Обновить объект (agent/admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/PropertyInput' } } },
        },
        responses: {
          200: { description: 'Обновлённый объект' },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
      delete: {
        tags: ['Properties'],
        summary: 'Удалить объект (agent/admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        responses: {
          204: { description: 'Удалено' },
          409: { description: 'По объекту есть сделки' },
        },
      },
    },
    '/deals': {
      get: {
        tags: ['Deals'],
        summary: 'Сделки текущего пользователя или все для сотрудников',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'status',
            in: 'query',
            schema: { type: 'string', enum: ['new', 'documents', 'signed', 'registered', 'closed', 'cancelled'] },
          },
        ],
        responses: {
          200: {
            description: 'Сделки',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { items: { type: 'array', items: { $ref: '#/components/schemas/Deal' } } },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Deals'],
        summary: 'Создать сделку',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['propertyId'],
                properties: {
                  propertyId: { type: 'string' },
                  clientId: { type: 'string' },
                  managerId: { type: 'string' },
                  amount: { type: 'number' },
                  commissionPercent: { type: 'number' },
                  agreementDate: { type: 'string', format: 'date-time' },
                  notes: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Созданная сделка' },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/deals/{id}': {
      get: {
        tags: ['Deals'],
        summary: 'Сделка по идентификатору',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        responses: {
          200: { description: 'Сделка' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Deals'],
        summary: 'Обновить сделку',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  clientId: { type: 'string' },
                  managerId: { type: 'string' },
                  status: { type: 'string' },
                  amount: { type: 'number' },
                  commissionPercent: { type: 'number' },
                  agreementDate: { type: 'string', format: 'date-time' },
                  closingDate: { type: 'string', format: 'date-time' },
                  notes: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Обновлённая сделка' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
      delete: {
        tags: ['Deals'],
        summary: 'Удалить сделку (agent/admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        responses: { 204: { description: 'Удалено' }, 401: { $ref: '#/components/responses/Unauthorized' } },
      },
    },
    '/deals/{dealId}/documents': {
      get: {
        tags: ['Documents'],
        summary: 'Документы сделки',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/DealIdPath' }],
        responses: {
          200: {
            description: 'Документы',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: { type: 'array', items: { $ref: '#/components/schemas/DealDocument' } },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Documents'],
        summary: 'Загрузить документ (multipart/form-data)',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/DealIdPath' }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: {
                  file: { type: 'string', format: 'binary' },
                  title: { type: 'string' },
                  type: { type: 'string', enum: ['contract', 'act', 'passport', 'other'] },
                  comment: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Загруженный документ' },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/documents/{id}/download': {
      get: {
        tags: ['Documents'],
        summary: 'Скачать документ',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        responses: { 200: { description: 'Файл' }, 404: { $ref: '#/components/responses/NotFound' } },
      },
    },
    '/documents/{id}': {
      patch: {
        tags: ['Documents'],
        summary: 'Изменить статус документа',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  status: { type: 'string', enum: ['pending', 'verified', 'rejected'] },
                  comment: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Обновлённый документ' } },
      },
      delete: {
        tags: ['Documents'],
        summary: 'Удалить документ',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        responses: { 204: { description: 'Удалено' } },
      },
    },
    '/payments': {
      get: {
        tags: ['Payments'],
        summary: 'Платежи по аренде',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Платежи',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: { type: 'array', items: { $ref: '#/components/schemas/Payment' } },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Payments'],
        summary: 'Создать платёж',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['dealId', 'dueDate', 'amount'],
                properties: {
                  dealId: { type: 'string' },
                  dueDate: { type: 'string', format: 'date-time' },
                  amount: { type: 'number', minimum: 1 },
                  note: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Созданный платёж' } },
      },
    },
    '/payments/{id}/pay': {
      patch: {
        tags: ['Payments'],
        summary: 'Отметить платёж оплаченным',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        responses: { 200: { description: 'Платёж оплачен' } },
      },
    },
    '/payments/{id}': {
      delete: {
        tags: ['Payments'],
        summary: 'Удалить платёж',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        responses: { 204: { description: 'Удалено' } },
      },
    },
    '/viewings': {
      get: {
        tags: ['Viewings'],
        summary: 'Заявки на просмотр',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Заявки',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: { type: 'array', items: { $ref: '#/components/schemas/Viewing' } },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Viewings'],
        summary: 'Записаться на просмотр',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['propertyId', 'scheduledAt'],
                properties: {
                  propertyId: { type: 'string' },
                  clientId: { type: 'string' },
                  scheduledAt: { type: 'string', format: 'date-time' },
                  note: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Созданная заявка' } },
      },
    },
    '/viewings/{id}': {
      patch: {
        tags: ['Viewings'],
        summary: 'Подтвердить или отменить просмотр',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { status: { type: 'string', enum: ['requested', 'confirmed', 'cancelled'] } },
              },
            },
          },
        },
        responses: { 200: { description: 'Обновлённая заявка' } },
      },
      delete: {
        tags: ['Viewings'],
        summary: 'Удалить заявку',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/IdPath' }],
        responses: { 204: { description: 'Удалено' } },
      },
    },
    '/ai/health': {
      get: {
        tags: ['AI'],
        summary: 'Состояние AI-интеграции',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Настройки AI' } },
      },
    },
    '/ai/describe': {
      post: {
        tags: ['AI'],
        summary: 'Сгенерировать описание объекта',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  type: { type: 'string' },
                  dealKind: { type: 'string' },
                  city: { type: 'string' },
                  address: { type: 'string' },
                  rooms: { type: 'number' },
                  areaSqm: { type: 'number' },
                  floor: { type: 'number' },
                  totalFloors: { type: 'number' },
                  yearBuilt: { type: 'number' },
                  price: { type: 'number' },
                  amenities: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Описание',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AIResult' } } },
          },
          502: { description: 'Ошибка AI-провайдера' },
        },
      },
    },
    '/ai/property-question': {
      post: {
        tags: ['AI'],
        summary: 'Ответить на вопрос по текущему объекту',
        description:
          'Сервер загружает объект по идентификатору, передаёт AI его параметры и до двух фотографий, затем возвращает ответ на вопрос.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['propertyId', 'question'],
                properties: {
                  propertyId: { type: 'string', example: '6b14555ab311d60a4c89180f' },
                  question: {
                    type: 'string',
                    minLength: 3,
                    maxLength: 600,
                    example: 'Подойдёт ли эта квартира для семьи с ребёнком?',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Ответ AI по объекту',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AIResult' } } },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { description: 'Требуется авторизация' },
          404: { description: 'Объект не найден' },
          502: { description: 'Ошибка AI-провайдера' },
        },
      },
    },
    '/ai/analyze-photo': {
      post: {
        tags: ['AI'],
        summary: 'Проанализировать фотографию объекта',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['image'],
                properties: {
                  image: { type: 'string', description: 'data:image/jpeg;base64,... (до 6 МБ)' },
                  context: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Результат анализа',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AIResult' } } },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          502: { description: 'Ошибка AI-провайдера' },
        },
      },
    },
  },
};

module.exports = openapi;
