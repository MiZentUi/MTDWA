const mongoose = require('mongoose');

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const dealDocumentSchema = new mongoose.Schema(
  {
    deal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deal',
      required: true,
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Укажите название документа'],
      trim: true,
      maxlength: [200, 'Название документа слишком длинное'],
    },
    type: {
      type: String,
      enum: {
        values: ['contract', 'act', 'passport', 'other'],
        message: 'Неизвестный тип документа',
      },
      default: 'other',
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    storedName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
      min: 1,
      max: [MAX_FILE_SIZE, 'Размер документа не должен превышать 10 МБ'],
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [500, 'Комментарий слишком длинный'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.storedName;
        delete ret.__v;
        return ret;
      },
    },
  }
);

dealDocumentSchema.virtual('downloadUrl').get(function downloadUrl() {
  return `/api/documents/${this._id}/download`;
});

module.exports = mongoose.model('DealDocument', dealDocumentSchema);
module.exports.MAX_FILE_SIZE = MAX_FILE_SIZE;
