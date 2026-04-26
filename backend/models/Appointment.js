const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    visitorName: {
      type: String,
     required: true 
    },
    visitorEmail: {
      type: String,
      required: true, 
      lowercase: true 
    },
    visitorPhone:   {
      type: String,
      required: true 
    },
    visitorCompany: {
      type: String,
      default: '' 
    },
    purpose: {
      type: String,
      required: true 
    },
    scheduledDate: {
      type: Date,
      required: true 
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'completed', 'cancelled'],
      default: 'pending',
    },
    visitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Visitor',
      default: null,
    },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
