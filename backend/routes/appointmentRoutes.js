const express     = require('express');
const Appointment = require('../models/Appointment');
const { protect, allowRoles } = require('../middleware/authMiddleware');
const { notifyAppointmentApproved, notifyAppointmentRejected } = require('../utils/notifications');

const router = express.Router();

// GET /api/appointments
router.get('/', protect, allowRoles('admin', 'security', 'employee'), async (req, res) => {
  try {
    const filter = req.user.role === 'employee' ? { hostId: req.user._id } : {};
    const { status, search } = req.query;

    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { visitorName:  { $regex: search, $options: 'i' } },
        { visitorEmail: { $regex: search, $options: 'i' } },
        { purpose:      { $regex: search, $options: 'i' } },
      ];
    }

    const appointments = await Appointment.find(filter)
      .populate('hostId', 'name email')
      .populate('visitorId', 'name email')
      .sort({ scheduledDate: -1 });

    res.json({ appointments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/appointments/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const appt = await Appointment.findById(req.params.id)
      .populate('hostId', 'name email')
      .populate('visitorId');
    if (!appt) return res.status(404).json({ message: 'Appointment not found' });
    res.json({ appointment: appt });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/appointments 
router.post('/', protect, allowRoles('admin', 'security', 'employee'), async (req, res) => {
  try {
    const { visitorName, visitorEmail, visitorPhone, visitorCompany, purpose, scheduledDate, notes } = req.body;

    if (!visitorName || !visitorEmail || !visitorPhone || !purpose || !scheduledDate) {
      return res.status(400).json({ message: 'Visitor name, email, phone, purpose and date are required' });
    }

    const appointment = await Appointment.create({
      hostId: req.user._id,
      visitorName, visitorEmail, visitorPhone, visitorCompany,
      purpose, scheduledDate, notes,
    });

    res.status(201).json({ message: 'Appointment created. Awaiting admin/security approval.', appointment });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/appointments/:id/status
router.put('/:id/status', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const { status, notes } = req.body;
    if (!['approved', 'rejected', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const appt = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status, ...(notes && { notes }) },
      { new: true }
    );
    if (!appt) return res.status(404).json({ message: 'Appointment not found' });
    if (status === 'approved')  await notifyAppointmentApproved(appt);
    if (status === 'rejected')  await notifyAppointmentRejected(appt);

    res.json({ message: `Appointment ${status}`, appointment: appt });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', protect, allowRoles('admin'), async (req, res) => {
  try {
    const appt = await Appointment.findByIdAndDelete(req.params.id);
    if (!appt) return res.status(404).json({ message: 'Appointment not found' });
    res.json({ message: 'Appointment deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
