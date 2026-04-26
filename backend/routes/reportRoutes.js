const express     = require('express');
const Visitor     = require('../models/Visitor');
const Pass        = require('../models/Pass');
const Appointment = require('../models/Appointment');
const CheckLog    = require('../models/CheckLog');
const { protect, allowRoles } = require('../middleware/authMiddleware');

const router = express.Router();
const toCSV = (rows, columns) => {
  const header = columns.map(c => `"${c.label}"`).join(',');
  const body   = rows.map(row =>
    columns.map(c => {
      const val = c.get(row);
      return `"${String(val ?? '').replace(/"/g, '""')}"`;
    }).join(',')
  );
  return [header, ...body].join('\n');
};

// GET /api/reports/summary
router.get('/summary', protect, allowRoles('admin', 'security'), async (_req, res) => {
  try {
    const [
      totalVisitors, pendingVisitors, approvedVisitors,
      totalPasses, activePasses,
      totalAppointments, pendingAppointments,
      checkins, checkouts,
    ] = await Promise.all([
      Visitor.countDocuments(),
      Visitor.countDocuments({ status: 'pending' }),
      Visitor.countDocuments({ status: 'approved' }),
      Pass.countDocuments(),
      Pass.countDocuments({ status: 'active' }),
      Appointment.countDocuments(),
      Appointment.countDocuments({ status: 'pending' }),
      CheckLog.countDocuments({ action: 'checkin' }),
      CheckLog.countDocuments({ action: 'checkout' }),
    ]);

    res.json({
      visitors:     { total: totalVisitors, pending: pendingVisitors, approved: approvedVisitors },
      passes:       { total: totalPasses, active: activePasses },
      appointments: { total: totalAppointments, pending: pendingAppointments },
      logs:         { checkins, checkouts },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/visitors
router.get('/visitors', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const { from, to, status, format } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to)   filter.createdAt.$lte = new Date(new Date(to).setHours(23,59,59,999));
    }

    const visitors = await Visitor.find(filter)
      .populate('hostId', 'name email')
      .sort({ createdAt: -1 });

    if (format === 'csv') {
      const csv = toCSV(visitors, [
        { label: 'Name',        get: r => r.name },
        { label: 'Email',       get: r => r.email },
        { label: 'Phone',       get: r => r.phone },
        { label: 'Company',     get: r => r.company },
        { label: 'Purpose',     get: r => r.purpose },
        { label: 'Status',      get: r => r.status },
        { label: 'Host',        get: r => r.hostId?.name },
        { label: 'Registered',  get: r => new Date(r.createdAt).toLocaleString() },
      ]);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="visitors.csv"');
      return res.send(csv);
    }

    res.json({ visitors });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/passes
router.get('/passes', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const { from, to, status, format } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to)   filter.createdAt.$lte = new Date(new Date(to).setHours(23,59,59,999));
    }

    const passes = await Pass.find(filter)
      .populate('visitorId', 'name email company purpose')
      .populate('issuedBy', 'name')
      .sort({ createdAt: -1 });

    if (format === 'csv') {
      const csv = toCSV(passes, [
        { label: 'Pass Number',  get: r => r.passNumber },
        { label: 'Visitor',      get: r => r.visitorId?.name },
        { label: 'Email',        get: r => r.visitorId?.email },
        { label: 'Company',      get: r => r.visitorId?.company },
        { label: 'Purpose',      get: r => r.visitorId?.purpose },
        { label: 'Status',       get: r => r.status },
        { label: 'Checked In',   get: r => r.checkedIn ? 'Yes' : 'No' },
        { label: 'Checked Out',  get: r => r.checkedOut ? 'Yes' : 'No' },
        { label: 'Valid Until',  get: r => new Date(r.validUntil).toLocaleString() },
        { label: 'Issued By',    get: r => r.issuedBy?.name },
        { label: 'Issued At',    get: r => new Date(r.createdAt).toLocaleString() },
      ]);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="passes.csv"');
      return res.send(csv);
    }

    res.json({ passes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/logs
router.get('/logs', protect, allowRoles('admin', 'security'), async (req, res) => {
  try {
    const { from, to, action, format } = req.query;
    const filter = {};
    if (action) filter.action = action;
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to)   filter.timestamp.$lte = new Date(new Date(to).setHours(23,59,59,999));
    }

    const logs = await CheckLog.find(filter)
      .populate('passId', 'passNumber')
      .populate('visitorId', 'name email company')
      .populate('performedBy', 'name role')
      .sort({ timestamp: -1 })
      .limit(1000);

    if (format === 'csv') {
      const csv = toCSV(logs, [
        { label: 'Action',       get: r => r.action },
        { label: 'Pass Number',  get: r => r.passId?.passNumber },
        { label: 'Visitor',      get: r => r.visitorId?.name },
        { label: 'Email',        get: r => r.visitorId?.email },
        { label: 'Company',      get: r => r.visitorId?.company },
        { label: 'Performed By', get: r => r.performedBy?.name },
        { label: 'Role',         get: r => r.performedBy?.role },
        { label: 'Timestamp',    get: r => new Date(r.timestamp).toLocaleString() },
        { label: 'Note',         get: r => r.note },
      ]);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="check-logs.csv"');
      return res.send(csv);
    }

    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
