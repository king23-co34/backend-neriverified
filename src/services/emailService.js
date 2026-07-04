const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function getTransporter() {
  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: { user: env.smtp.user, pass: env.smtp.pass }
    });
  }
  return transporter;
}

async function sendBookingNotification(booking) {
  const t = getTransporter();
  if (!t || !env.smtp.to) {
    console.log('[emailService] SMTP not configured — skipping booking email notification.');
    return { sent: false };
  }

  const html = `
    <h2>New Short Let Enquiry — Neristay</h2>
    <p><strong>Name:</strong> ${booking.name}</p>
    <p><strong>Phone:</strong> ${booking.phone}</p>
    <p><strong>Email:</strong> ${booking.email || 'N/A'}</p>
    <p><strong>Check-in:</strong> ${booking.checkIn ? new Date(booking.checkIn).toDateString() : 'Not specified'}</p>
    <p><strong>Check-out:</strong> ${booking.checkOut ? new Date(booking.checkOut).toDateString() : 'Not specified'}</p>
    <p><strong>Guests:</strong> ${booking.guests || 'Not specified'}</p>
    <p><strong>Message:</strong> ${booking.message || 'N/A'}</p>
    <p><strong>Source:</strong> ${booking.source}</p>
  `;

  try {
    await t.sendMail({
      from: env.smtp.from,
      to: env.smtp.to,
      subject: `New booking enquiry from ${booking.name}`,
      html
    });
    return { sent: true };
  } catch (err) {
    console.error('[emailService] Failed to send booking notification email:', err.message);
    return { sent: false, error: err.message };
  }
}

module.exports = { sendBookingNotification };
