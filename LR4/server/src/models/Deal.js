const mongoose = require('mongoose');

const dealSchema = new mongoose.Schema(
  {
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Выберите объект недвижимости'],
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Выберите клиента'],
    },
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Выберите менеджера'],
    },
    status: {
      type: String,
      enum: {
        values: ['new', 'documents', 'signed', 'registered', 'closed', 'cancelled'],
        message: 'Неизвестный статус сделки',
      },
      default: 'new',
    },
    amount: {
      type: Number,
      min: [1, 'Сумма сделки должна быть положительной'],
      required: [true, 'Укажите сумму сделки'],
    },
    commissionPercent: {
      type: Number,
      min: [0, 'Комиссия не может быть отрицательной'],
      max: [100, 'Комиссия не может превышать 100%'],
      default: 3,
    },
    agreementDate: {
      type: Date,
      default: Date.now,
    },
    closingDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Заметка слишком длинная'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

dealSchema.virtual('commissionAmount').get(function commissionAmount() {
  return Math.round(this.amount * (this.commissionPercent / 100) * 100) / 100;
});

dealSchema.pre('validate', function validateDates(next) {
  if (this.closingDate && this.agreementDate) {
    const agreementDay = new Date(this.agreementDate).toISOString().slice(0, 10);
    const closingDay = new Date(this.closingDate).toISOString().slice(0, 10);
    if (closingDay < agreementDay) {
      this.invalidate('closingDate', 'Дата закрытия не может быть раньше даты договора');
    }
  }
  next();
});

dealSchema.index({ client: 1, createdAt: -1 });
dealSchema.index({ manager: 1, status: 1 });

module.exports = mongoose.model('Deal', dealSchema);
