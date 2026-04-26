const mongoose = require('mongoose');

const checkLogSchema = new mongoose.Schema(
  {
    passId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pass',
      required: true,
    },

    visitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Visitor',
      required: true,
    },

    action: {
      type: String,
      enum: ['checkin', 'checkout'],
      required: true,
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    timestamp: { type: Date, default: Date.now },
    note: { type: String, default: '' },
  },
  { timestamps: false }
);

module.exports = mongoose.model('CheckLog', checkLogSchema);
