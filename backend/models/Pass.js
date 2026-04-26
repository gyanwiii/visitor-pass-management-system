const mongoose = require('mongoose');

const passSchema = new mongoose.Schema(
  {
    visitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Visitor',
      required: true,
    },

    passNumber: { type: String, required: true, unique: true },
    qrCode: { type: String },
    pdfPath: { type: String, default: '' },
    validUntil:  { type: Date, required: true },
    checkedIn:   { type: Boolean, default: false },
    checkedOut:  { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['active', 'expired', 'revoked'],
      default: 'active',
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pass', passSchema);
