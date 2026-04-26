const express = require('express');
const Visitor = require('../models/Visitor');
const { protect, allowRoles } = require('../middleware/authMiddleware');
const upload  = require('../middleware/uploadMiddleware');

const router = express.Router();

// GET /api/visitors
router.get('/', protect, allowRoles('admin', 'security', 'employee'), async (req, res) => {
  try {
    const filter = req.user.role === 'employee' ? { hostId: req.user._id } : {};
    const { status, search } = req.query;

    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name:    { $regex: search, $options: 'i' } },
        { email:   { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { purpose: { $regex: search, $options: 'i' } },
      ];
    }

    const visitors = await Visitor.find(filter)
      .populate('hostId', 'name email')
      .populate('registeredBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ visitors });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/visitors/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.params.id)
      .populate('hostId', 'name email')
      .populate('registeredBy', 'name');
    if (!visitor) return res.status(404).json({ message: 'Visitor not found' });
    res.json({ visitor });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/visitors
router.post('/', protect, upload.single('photo'), async (req, res) => {
  try {
    const { name, email, phone, company, purpose, hostId } = req.body;
    if (!name || !email || !phone || !purpose) {
      return res.status(400).json({ message: 'Name, email, phone and purpose are required' });
    }

    const photoPath = req.file ? `/uploads/${req.file.filename}` : '';

    const visitor = await Visitor.create({
      name, email, phone, company, purpose, hostId,
      photo: photoPath,
      registeredBy: req.user._id,
    });

    res.status(201).json({ message: 'Visitor registered successfully', visitor });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/visitors/:id 
router.put('/:id', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const { status } = req.body;
    const visitor = await Visitor.findByIdAndUpdate(
      req.params.id, { status }, { new: true }
    );
    if (!visitor) return res.status(404).json({ message: 'Visitor not found' });
    res.json({ message: `Visitor ${status}`, visitor });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/visitors/:id  
router.delete('/:id', protect, allowRoles('admin'), async (req, res) => {
  try {
    const visitor = await Visitor.findByIdAndDelete(req.params.id);
    if (!visitor) return res.status(404).json({ message: 'Visitor not found' });
    res.json({ message: 'Visitor deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
