require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const mongoose= require('mongoose');
const QRCode = require('qrcode');
const User = require('./models/User');
const Visitor = require('./models/Visitor');
const Pass = require('./models/Pass');
const Appointment = require('./models/Appointment');
const CheckLog= require('./models/CheckLog');

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to:', mongoose.connection.name);
  console.log('Connected to MongoDB');
  await Promise.all([
    User.deleteMany({}),
    Visitor.deleteMany({}),
    Pass.deleteMany({}),
    Appointment.deleteMany({}),
    CheckLog.deleteMany({}),
  ]);
  console.log('Cleared existing data');

  const admin = await User.create({
    name: 'Admin User', email: 'admin@test.com',
    password: 'admin123', role: 'admin', isVerified: true,
  });
  const security = await User.create({
    name: 'Security Guard', email: 'security@test.com',
    password: 'security123', role: 'security', isVerified: true,
  });
  const employee = await User.create({
    name: 'Gyanwi Gupta', email: 'employee@test.com',
    password: 'employee123', role: 'employee', isVerified: true, company: 'ACME Corp',
  });

  console.log('Created 3 users');

  const v1 = await Visitor.create({
    name: 'CKG', email: 'ckg@example.com', phone: '9876543210',
    company: 'Consulting Group', purpose: 'Business Meeting',
    hostId: employee._id, registeredBy: employee._id, status: 'approved',
  });
  console.log('Created 1 visitor');

  // Appointments
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date(); nextWeek.setDate(nextWeek.getDate() + 7);
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);

  await Appointment.create([
    {
      hostId: employee._id, visitorName: 'Rekha', visitorEmail: 'rekha@gmail.com',
      visitorPhone: '3411222333', visitorCompany: 'XYZ',
      purpose: 'Discussion', scheduledDate: tomorrow, status: 'approved',
    }
  ]);
  console.log('Created 1 appointments');

  // Passes 
  const makePass = async (visitor, hoursValid, checkedIn = false, checkedOut = false) => {
    const d = new Date();
    const ym = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}`;
    const rand = Math.random().toString(36).substring(2,7).toUpperCase();
    const passNumber = `VP${ym}${rand}`;
    const validUntil = new Date(Date.now() + hoursValid * 3600000);
    const qrCode     = await QRCode.toDataURL(passNumber);
    const status     = checkedOut ? 'expired' : 'active';
    return Pass.create({
      visitorId: visitor._id, passNumber, qrCode, validUntil,
      checkedIn, checkedOut, status, issuedBy: security._id,
    });
  };

  const p1 = await makePass(v1, 8, true, true);
  console.log('Created 1 pass');

  // CheckLogs
  const hourAgo  = new Date(Date.now() - 3600000);
  const twoHours = new Date(Date.now() - 7200000);

  await CheckLog.create([
    { passId: p1._id, visitorId: v1._id, action: 'checkin',  performedBy: security._id, timestamp: hourAgo },
    { passId: p1._id, visitorId: v1._id, action: 'checkout', performedBy: security._id, timestamp: new Date() },
  ]);
  console.log('Created 1 check log');

  console.log('\n Seed complete! Login credentials:\n');
  console.log('  Admin    → admin@test.com      / admin123');
  console.log('  Security → security@test.com   / security123');
  console.log('  Employee → employee@test.com   / employee123');
  console.log('  Employee → priya@test.com      / employee123');
  console.log('  Visitor  → visitor@test.com    / visitor123\n');

  await mongoose.disconnect();
};

run().catch(err => { console.error('Seed failed:', err.message); process.exit(1); });
