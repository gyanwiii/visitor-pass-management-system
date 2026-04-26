const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: false,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  return transporter;
};

const sendEmail = async ({ to, subject, html }) => {
  const t = getTransporter();
  if (!t) {
    console.log(`[EMAIL SKIPPED — not configured] To: ${to} | Subject: ${subject}`);
    return;
  }
  try {
    await t.sendMail({ from: process.env.EMAIL_FROM, to, subject, html });
    console.log(`[EMAIL SENT] To: ${to}`);
  } catch (err) {
    console.error('[EMAIL ERROR]', err.message);
  }
};

const sendSMS = async ({ to, body }) => {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_FROM) {
    console.log(`[SMS SKIPPED — not configured] To: ${to} | Body: ${body}`);
    return;
  }
  try {
    const twilio = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    await twilio.messages.create({ from: process.env.TWILIO_FROM, to, body });
    console.log(`[SMS SENT] To: ${to}`);
  } catch (err) {
    console.error('[SMS ERROR]', err.message);
  }
};

const notifyAppointmentApproved = async (appointment) => {
  const { visitorEmail, visitorName, scheduledDate, visitorPhone } = appointment;
  const dateStr = new Date(scheduledDate).toLocaleString();

  await sendEmail({
    to: visitorEmail,
    subject: 'Your Visit Has Been Approved',
    html: `
      <h2>Visit Confirmed</h2>
      <p>Hello ${visitorName},</p>
      <p>Your appointment scheduled for <strong>${dateStr}</strong> has been approved.</p>
      <p>Please present this email or your pass QR code at reception.</p>
      <br><p>Visitor Pass System</p>
    `,
  });

  if (visitorPhone) {
    await sendSMS({
      to: visitorPhone,
      body: `VPS: Your visit on ${dateStr} is approved. Please carry a photo ID.`,
    });
  }
};

const notifyPassIssued = async (visitor, pass) => {
  await sendEmail({
    to: visitor.email,
    subject: `Your Visitor Pass — ${pass.passNumber}`,
    html: `
      <h2>Visitor Pass Issued</h2>
      <p>Hello ${visitor.name},</p>
      <p>Your pass number is <strong>${pass.passNumber}</strong>.</p>
      <p>It is valid until <strong>${new Date(pass.validUntil).toLocaleString()}</strong>.</p>
      <p>Show the QR code at the entrance for check-in.</p>
      <br><p>Visitor Pass System</p>
    `,
  });
};

const notifyAppointmentRejected = async (appointment) => {
  await sendEmail({
    to: appointment.visitorEmail,
    subject: 'Visit Request Update',
    html: `
      <h2>Visit Request Not Approved</h2>
      <p>Hello ${appointment.visitorName},</p>
      <p>Unfortunately your visit request scheduled for 
        <strong>${new Date(appointment.scheduledDate).toLocaleString()}</strong> 
        could not be approved at this time.</p>
      <p>Please contact the host for further assistance.</p>
      <br><p>Visitor Pass System</p>
    `,
  });
};

module.exports = {
  sendEmail,
  sendSMS,
  notifyAppointmentApproved,
  notifyAppointmentRejected,
  notifyPassIssued,
};
