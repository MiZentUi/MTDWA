const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Укажите название объекта'],
      trim: true,
      minlength: [5, 'Название слишком короткое'],
      maxlength: [200, 'Название слишком длинное'],
    },
    type: {
      type: String,
      enum: {
        values: ['apartment', 'house', 'office', 'commercial'],
        message: 'Неизвестный тип недвижимости',
      },
      required: [true, 'Выберите тип недвижимости'],
    },
    dealKind: {
      type: String,
      enum: {
        values: ['sale', 'rent'],
        message: 'Сделка может быть продажей или арендой',
      },
      required: [true, 'Выберите вид сделки'],
    },
    status: {
      type: String,
      enum: {
        values: ['available', 'reserved', 'sold', 'rented'],
        message: 'Неизвестный статус объекта',
      },
      default: 'available',
    },
    city: {
      type: String,
      required: [true, 'Укажите город'],
      trim: true,
      maxlength: [100, 'Название города слишком длинное'],
    },
    address: {
      type: String,
      required: [true, 'Укажите адрес'],
      trim: true,
      maxlength: [255, 'Адрес слишком длинный'],
    },
    description: {
      type: String,
      required: [true, 'Добавьте описание'],
      trim: true,
      minlength: [20, 'Описание должно содержать минимум 20 символов'],
      maxlength: [4000, 'Описание слишком длинное'],
    },
    rooms: {
      type: Number,
      min: [1, 'Количество комнат должно быть не меньше 1'],
      max: [50, 'Слишком много комнат'],
      required: [true, 'Укажите количество комнат'],
    },
    areaSqm: {
      type: Number,
      min: [10, 'Площадь должна быть не меньше 10 м²'],
      max: [5000, 'Слишком большая площадь'],
      required: [true, 'Укажите площадь'],
    },
    price: {
      type: Number,
      min: [1, 'Цена должна быть положительной'],
      max: [100000000, 'Цена слишком большая'],
      required: [true, 'Укажите цену'],
    },
    floor: {
      type: Number,
      min: [0, 'Этаж не может быть отрицательным'],
      max: [200, 'Слишком высокий этаж'],
      default: 1,
    },
    totalFloors: {
      type: Number,
      min: [1, 'Количество этажей должно быть положительным'],
      max: [200, 'Слишком много этажей'],
      default: 1,
    },
    yearBuilt: {
      type: Number,
      min: [1800, 'Год постройки слишком ранний'],
      max: [new Date().getFullYear() + 2, 'Год постройки не может быть в далёком будущем'],
      default: 2000,
    },
    ownerName: {
      type: String,
      trim: true,
      maxlength: [120, 'Имя владельца слишком длинное'],
      default: '',
    },
    ownerPhone: {
      type: String,
      trim: true,
      default: '',
      match: [/^$|^[+0-9 ()-]{7,20}$/, 'Некорректный телефон владельца'],
    },
    amenities: {
      type: [{ type: String, trim: true, maxlength: 60 }],
      default: [],
    },
    imageUrls: {
      type: [{ type: String, trim: true }],
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length >= 1 && value.length <= 8;
        },
        message: 'У объекта должно быть от 1 до 8 изображений',
      },
      default: ['/properties/p1.jpg'],
    },
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    views: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

propertySchema.virtual('pricePerSqm').get(function pricePerSqm() {
  if (!this.areaSqm) return 0;
  return Math.round(this.price / this.areaSqm);
});

propertySchema.index({ title: 'text', city: 'text', address: 'text', description: 'text' });
propertySchema.index({ price: 1, areaSqm: 1, createdAt: -1 });

module.exports = mongoose.model('Property', propertySchema);
