const mongoose = require('mongoose');

const leasePaymentSchema = new mongoose.Schema(
  {
    deal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deal',
      required: [true, 'Выберите сделку'],
      index: true,
    },
    dueDate: {
      type: Date,
      required: [true, 'Укажите дату платежа'],
    },
    amount: {
      type: Number,
      required: [true, 'Укажите сумму платежа'],
      min: [1, 'Сумма должна быть положительной'],
    },
    paid: {
      type: Boolean,
      default: false,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Заметка слишком длинная'],
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

leasePaymentSchema.virtual('isOverdue').get(function isOverdue() {
  return !this.paid && this.dueDate instanceof Date && this.dueDate.getTime() < Date.now();
});

leasePaymentSchema.index({ dueDate: 1, paid: 1 });

module.exports = mongoose.model('LeasePayment', leasePaymentSchema);
