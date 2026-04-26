const express  = require('express');
const CheckLog = require('../models/CheckLog');
const { protect, allowRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/logs
router.get('/', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const filter = {};
    const { action, from, to } = req.query;
    if (action) filter.action = action;
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to)   filter.timestamp.$lte = new Date(to);
    }

    const logs = await CheckLog.find(filter)
      .populate('passId', 'passNumber')
      .populate('visitorId', 'name email company')
      .populate('performedBy', 'name role')
      .sort({ timestamp: -1 })
      .limit(500);

    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/logs/pass/:passId 
router.get('/pass/:passId', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const logs = await CheckLog.find({ passId: req.params.passId })
      .populate('performedBy', 'name role')
      .sort({ timestamp: -1 });
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
