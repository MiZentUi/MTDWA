const mongoose = require('mongoose');

const viewingSchema = new mongoose.Schema(
  {
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Выберите объект'],
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Выберите клиента'],
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Укажите дату и время просмотра'],
      validate: {
        validator(value) {
          return value instanceof Date && value.getTime() > Date.now() - 60 * 1000;
        },
        message: 'Просмотр нельзя назначить в прошлом',
      },
    },
    status: {
      type: String,
      enum: ['requested', 'confirmed', 'cancelled'],
      default: 'requested',
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Комментарий слишком длинный'],
      default: '',
    },
  },
  { timestamps: true }
);

viewingSchema.index({ scheduledAt: 1, status: 1 });

module.exports = mongoose.model('Viewing', viewingSchema);
