import { env, isEmailConfigured } from '../config/env.js';
import { getMailTransporter } from '../config/mailer.js';

export async function sendBookingConfirmationEmail({ user, booking }) {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      message:
        'Email delivery skipped: SMTP credentials are not configured in this environment.',
    };
  }

  const transporter = getMailTransporter();
  if (!transporter) {
    return {
      sent: false,
      message: 'Email transporter unavailable.',
    };
  }

  const formattedDate = new Date(booking.eventSnapshot.dateTime).toLocaleString('en-US', {
    dateStyle: 'full',
    timeStyle: 'short',
  });

  const seatList = booking.seats.join(', ');

  const text = [
    `Hey ${user.name},`,
    '',
    `Your tickets for ${booking.eventSnapshot.title} are confirmed!`,
    '',
    `Booking Code: ${booking.bookingCode}`,
    `Venue: ${booking.eventSnapshot.venue} (${booking.eventSnapshot.city})`,
    `Date & Time: ${formattedDate}`,
    `Seats (${booking.quantity}): ${seatList}`,
    `Total Paid: $${booking.totalAmount.toFixed(2)}`,
    '',
    'Show your booking code at the entrance. See you under the neon lights!',
    '— Neon Nights Box Office',
  ].join('\n');

  const html = `
    <div style="background:#080a16;color:#f4f4ff;font-family:Arial,sans-serif;padding:28px;border-radius:12px;max-width:560px;margin:0 auto;border:1px solid #2b235a;">
      <div style="text-align:center;margin-bottom:20px;">
        <h1 style="margin:0;color:#00f0ff;letter-spacing:2px;font-size:24px;">NEON NIGHTS</h1>
        <p style="margin:6px 0 0;color:#ff2e93;font-size:13px;letter-spacing:1px;">DIGITAL TICKET CONFIRMATION</p>
      </div>
      <div style="background:#11152c;padding:20px;border-radius:10px;border:1px solid #ff2e93;">
        <p style="margin:0 0 12px;">Hey <strong>${user.name}</strong>, your pass is locked in.</p>
        <h2 style="margin:0 0 10px;color:#ffffff;">${booking.eventSnapshot.title}</h2>
        <p style="margin:4px 0;color:#c9cbe8;"><strong>Booking Code:</strong> <span style="color:#00f0ff;font-family:monospace;font-size:16px;">${booking.bookingCode}</span></p>
        <p style="margin:4px 0;color:#c9cbe8;"><strong>Venue:</strong> ${booking.eventSnapshot.venue}, ${booking.eventSnapshot.city}</p>
        <p style="margin:4px 0;color:#c9cbe8;"><strong>Date &amp; Time:</strong> ${formattedDate}</p>
        <p style="margin:4px 0;color:#c9cbe8;"><strong>Seats (${booking.quantity}):</strong> ${seatList}</p>
        <p style="margin:12px 0 0;font-size:18px;color:#ff8c42;"><strong>Total: $${booking.totalAmount.toFixed(2)}</strong></p>
      </div>
      <p style="margin:18px 0 0;font-size:12px;color:#8a8fb5;text-align:center;">
        Present booking code <strong>${booking.bookingCode}</strong> at venue check-in.
      </p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: env.email.from,
      to: user.email,
      subject: `Neon Nights Pass Confirmed: ${booking.eventSnapshot.title} (${booking.bookingCode})`,
      text,
      html,
    });

    return {
      sent: true,
      message: `Confirmation email sent to ${user.email}.`,
      sentAt: new Date(),
    };
  } catch (err) {
    console.error('[email] Failed to send confirmation:', err.message);
    return {
      sent: false,
      message: `Email delivery failed: ${err.message}`,
    };
  }
}
