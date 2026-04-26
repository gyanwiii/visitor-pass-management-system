const express  = require('express');
const path     = require('path');
const QRCode   = require('qrcode');
const Pass     = require('../models/Pass');
const Visitor  = require('../models/Visitor');
const CheckLog = require('../models/CheckLog');
const { protect, allowRoles } = require('../middleware/authMiddleware');
const { generateBadgePDF }    = require('../utils/pdfGenerator');
const { notifyPassIssued }    = require('../utils/notifications');

const router = express.Router();

const generatePassNumber = () => {
  const d = new Date();
  const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `VP${ym}${rand}`;
};

// POST /api/passes
router.post('/', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const { visitorId, validHours = 8 } = req.body;

    const visitor = await Visitor.findById(visitorId);
    if (!visitor) return res.status(404).json({ message: 'Visitor not found' });
    if (visitor.status !== 'approved') {
      return res.status(400).json({ message: 'Visitor must be approved before issuing a pass' });
    }

    const passNumber = generatePassNumber();
    const validUntil = new Date(Date.now() + validHours * 60 * 60 * 1000);
    const qrCode     = await QRCode.toDataURL(passNumber);

    const pass = await Pass.create({
      visitorId, passNumber, qrCode, validUntil, issuedBy: req.user._id,
    });

    try {
      const pdfPath = await generateBadgePDF(visitor, pass);
      pass.pdfPath  = `/uploads/badges/badge-${passNumber}.pdf`;
      await pass.save();
    } catch (pdfErr) {
      console.error('PDF generation failed (non-fatal):', pdfErr.message);
    }

    await notifyPassIssued(visitor, pass);

    res.status(201).json({ message: 'Pass issued successfully', pass });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/passes
router.get('/', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const filter = {};
    const { status, search } = req.query;
    if (status) filter.status = status;

    let passes = await Pass.find(filter)
      .populate('visitorId', 'name email phone company purpose')
      .populate('issuedBy', 'name')
      .sort({ createdAt: -1 });

    if (search) {
      const s = search.toLowerCase();
      passes = passes.filter(p =>
        p.passNumber.toLowerCase().includes(s) ||
        p.visitorId?.name?.toLowerCase().includes(s) ||
        p.visitorId?.company?.toLowerCase().includes(s)
      );
    }

    res.json({ passes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/passes/my
router.get('/my', protect, allowRoles('visitor'), async (req, res) => {
  try {
    const visitors = await Visitor.find({ email: req.user.email });
    const visitorIds = visitors.map(v => v._id);
    const passes = await Pass.find({ visitorId: { $in: visitorIds } })
      .populate('visitorId', 'name email purpose')
      .sort({ createdAt: -1 });
    res.json({ passes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/passes/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const pass = await Pass.findById(req.params.id)
      .populate('visitorId', 'name email phone company purpose photo')
      .populate('issuedBy', 'name');
    if (!pass) return res.status(404).json({ message: 'Pass not found' });
    res.json({ pass });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/passes/:id/download 
router.get('/:id/download', protect, async (req, res) => {
  try {
    const pass = await Pass.findById(req.params.id).populate('visitorId');
    if (!pass) return res.status(404).json({ message: 'Pass not found' });

    if (!pass.pdfPath) {
      const pdfPath = await generateBadgePDF(pass.visitorId, pass);
      pass.pdfPath = `/uploads/badges/badge-${pass.passNumber}.pdf`;
      await pass.save();
    }

    const absPath = path.join(__dirname, '..', pass.pdfPath);
    res.download(absPath, `badge-${pass.passNumber}.pdf`);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/passes/:id/checkin
router.put('/:id/checkin', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const pass = await Pass.findById(req.params.id);
    if (!pass) return res.status(404).json({ message: 'Pass not found' });
    if (pass.status !== 'active') return res.status(400).json({ message: `Pass is ${pass.status}` });
    if (new Date() > pass.validUntil) return res.status(400).json({ message: 'Pass has expired' });
    if (pass.checkedIn) return res.status(400).json({ message: 'Already checked in' });

    pass.checkedIn = true;
    await pass.save();
    await CheckLog.create({
      passId: pass._id, visitorId: pass.visitorId,
      action: 'checkin', performedBy: req.user._id,
      note: req.body.note || '',
    });

    res.json({ message: 'Visitor checked in', pass });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/passes/:id/checkout
router.put('/:id/checkout', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const pass = await Pass.findById(req.params.id);
    if (!pass) return res.status(404).json({ message: 'Pass not found' });
    if (!pass.checkedIn) return res.status(400).json({ message: 'Visitor has not checked in' });
    if (pass.checkedOut) return res.status(400).json({ message: 'Already checked out' });

    pass.checkedOut = true;
    pass.status     = 'expired';
    await pass.save();

    await CheckLog.create({
      passId: pass._id, visitorId: pass.visitorId,
      action: 'checkout', performedBy: req.user._id,
      note: req.body.note || '',
    });

    res.json({ message: 'Visitor checked out', pass });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/passes/:id/revoke
router.put('/:id/revoke', protect, allowRoles('admin'), async (req, res) => {
  try {
    const pass = await Pass.findByIdAndUpdate(
      req.params.id, { status: 'revoked' }, { new: true }
    );
    if (!pass) return res.status(404).json({ message: 'Pass not found' });
    res.json({ message: 'Pass revoked', pass });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
