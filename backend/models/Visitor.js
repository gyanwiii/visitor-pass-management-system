const mongoose = require('mongoose');

const visitorSchema = new mongoose.Schema(
  {
    name:    { type: String, required: true, trim: true },
    email:   { type: String, required: true, lowercase: true },
    phone:   { type: String, required: true },
    company: { type: String, default: '' },
    purpose: { type: String, required: true },
    photo: { type: String, default: '' },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    registeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Visitor', visitorSchema);
