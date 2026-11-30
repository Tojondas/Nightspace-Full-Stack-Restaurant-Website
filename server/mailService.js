import tls from 'node:tls';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const RESERVATION_STATUS_CONFIG = {
  confirmed: {
    key: 'confirmed',
    label: 'CONFIRMED',
    icon: '&#10003;',
    accent: '#34D399',
    accentBorder: 'rgba(52, 211, 153, 0.45)',
    accentSurface: '#0B281E',
    subjectPrefix: 'Confirmed: NIGHTSPACE Table Reservation',
    heading: 'Your Table Is Confirmed',
    message:
      'Thank you for choosing NIGHTSPACE Bar & Lounge. Your table reservation has been approved and locked in by our concierge desk.',
    instructions: [
      'Please arrive 15 minutes prior to your seating time; tables are held for 20 minutes.',
      'Dress Code: Smart luxury evening attire.',
      'Need to modify party size or bottle service? Reply directly or call our concierge line.',
    ],
  },
  pending: {
    key: 'pending',
    label: 'PENDING',
    icon: '&#9203;',
    accent: '#D8AA54',
    accentBorder: 'rgba(216, 170, 84, 0.48)',
    accentSurface: '#231B0B',
    subjectPrefix: 'Pending Review: NIGHTSPACE Table Reservation',
    heading: 'Reservation Pending Review',
    message:
      'We have received your NIGHTSPACE reservation details and our concierge team is currently reviewing lounge seating and VIP booth availability.',
    instructions: [
      'No action is needed from you right now — you will receive another email once confirmed.',
      'For urgent same-night seating or private salon buyouts, contact our concierge desk directly.',
    ],
  },
  cancelled: {
    key: 'cancelled',
    label: 'CANCELLED',
    icon: '&#10005;',
    accent: '#F87171',
    accentBorder: 'rgba(248, 113, 113, 0.45)',
    accentSurface: '#2A1114',
    subjectPrefix: 'Cancelled: NIGHTSPACE Table Reservation',
    heading: 'Reservation Cancelled',
    message:
      'Your NIGHTSPACE table reservation has been cancelled and your table allocation has been released from our evening schedule.',
    instructions: [
      'No cancellation fee applies to this update.',
      'Whenever you are ready for another evening, submit a new reservation anytime on NIGHTSPACE.',
    ],
  },
  rejected: {
    key: 'rejected',
    label: 'REJECTED',
    icon: '!',
    accent: '#C46D73',
    accentBorder: 'rgba(196, 109, 115, 0.45)',
    accentSurface: '#241417',
    subjectPrefix: 'Unable to Accommodate: NIGHTSPACE Reservation Update',
    heading: 'Reservation Request Declined',
    message:
      'Unfortunately, we are unable to accommodate your requested seating date, time slot, or VIP booth capacity at NIGHTSPACE Bar & Lounge.',
    instructions: [
      'Peak nights and private salon tables book out quickly.',
      'Please submit a new request for an alternate seating time (19:30 – 00:00) or contact our concierge line for priority assistance.',
    ],
  },
};

const ENQUIRY_STATUS_CONFIG = {
  replied: {
    key: 'replied',
    label: 'REPLIED',
    icon: '&#9993;',
    accent: '#34D399',
    accentBorder: 'rgba(52, 211, 153, 0.45)',
    accentSurface: '#0B281E',
    subjectPrefix: 'Concierge Reply: NIGHTSPACE Enquiry Update',
    heading: 'Concierge Reviewed Your Enquiry',
    message:
      'Our NIGHTSPACE concierge team has reviewed your enquiry and responded to your request. Thank you for connecting with us.',
    instructions: [
      'Reply directly to this email if you would like to share additional guest preferences or event timing.',
    ],
  },
  closed: {
    key: 'closed',
    label: 'CLOSED',
    icon: '&#10003;',
    accent: '#D8AA54',
    accentBorder: 'rgba(216, 170, 84, 0.48)',
    accentSurface: '#231B0B',
    subjectPrefix: 'Closed: NIGHTSPACE Concierge Enquiry',
    heading: 'Your Enquiry Has Been Closed',
    message:
      'Your NIGHTSPACE concierge enquiry has been resolved and closed. We look forward to welcoming you soon.',
    instructions: [
      'Need further assistance later? Reach out anytime via our Contact page or concierge phone line.',
    ],
  },
  new: {
    key: 'new',
    label: 'RECEIVED',
    icon: '&#9203;',
    accent: '#D8AA54',
    accentBorder: 'rgba(216, 170, 84, 0.48)',
    accentSurface: '#231B0B',
    subjectPrefix: 'Received: NIGHTSPACE Concierge Enquiry',
    heading: 'Enquiry Received',
    message: 'Our concierge team has received your enquiry and will respond shortly.',
    instructions: ['Typical concierge response time is within 24 hours.'],
  },
};

export function resolveNotificationConfig(payload) {
  const kind = payload.kind === 'enquiry' ? 'enquiry' : 'reservation';
  const rawStatus = String(payload.status || '').toLowerCase().trim();

  if (kind === 'enquiry') {
    const cfg = ENQUIRY_STATUS_CONFIG[rawStatus] || ENQUIRY_STATUS_CONFIG.new;
    const topic = payload.subject ? String(payload.subject).trim() : 'Concierge Enquiry';
    return {
      ...cfg,
      subject: `${cfg.subjectPrefix} — ${topic}`,
      kindLabel: 'Concierge Enquiry',
    };
  }

  let normalizedKey = 'pending';
  if (rawStatus === 'confirmed' || rawStatus === 'reviewed' || rawStatus === 'received') {
    normalizedKey = 'confirmed';
  } else if (rawStatus === 'rejected' || rawStatus === 'declined') {
    normalizedKey = 'rejected';
  } else if (rawStatus === 'cancelled' || rawStatus === 'archived' || rawStatus === 'deleted') {
    normalizedKey = 'cancelled';
  }

  const cfg = RESERVATION_STATUS_CONFIG[normalizedKey];
  const dateSuffix = payload.date ? ` (${payload.date})` : '';
  return {
    ...cfg,
    subject: `${cfg.subjectPrefix}${dateSuffix}`,
    kindLabel: 'Table Reservation',
  };
}

function renderDetailRow(label, value, accentColor) {
  if (!value) return '';
  return `
    <tr>
      <td style="padding:9px 0;border-bottom:1px solid rgba(216,170,84,0.14);font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#93A69C;width:40%;vertical-align:top;">
        ${escapeHtml(label)}
      </td>
      <td style="padding:9px 0;border-bottom:1px solid rgba(216,170,84,0.14);font-size:14px;font-weight:600;color:${accentColor || '#F6F3EB'};text-align:right;vertical-align:top;">
        ${escapeHtml(value)}
      </td>
    </tr>`;
}

export function buildGuestNotificationEmail(payload) {
  const cfg = resolveNotificationConfig(payload);
  const guestName = String(payload.guestName || 'Valued Guest').trim();
  const reservationRef = payload.reservationId
    ? `NS-${String(payload.reservationId).padStart(4, '0')}`
    : '';
  const dateStr = payload.date ? String(payload.date) : '';
  const timeStr = payload.time ? String(payload.time) : '';
  const guestsCount = payload.guests ? `${Number(payload.guests)} Guests` : '';
  const phoneStr = payload.phone ? String(payload.phone) : '';
  const requestsStr = payload.requests ? String(payload.requests) : '';
  const enquiryTopic = payload.subject ? String(payload.subject) : '';

  const textParts = [
    `NIGHTSPACE BAR & LOUNGE — ${cfg.label}`,
    '',
    cfg.heading,
    `Hello ${guestName},`,
    '',
    cfg.message,
    '',
    ...(reservationRef ? [`Booking Ref: ${reservationRef}`] : []),
    ...(enquiryTopic ? [`Topic: ${enquiryTopic}`] : []),
    ...(dateStr ? [`Date: ${dateStr}`] : []),
    ...(timeStr ? [`Seating Time: ${timeStr}`] : []),
    ...(guestsCount ? [`Party Size: ${guestsCount}`] : []),
    ...(phoneStr ? [`Phone: ${phoneStr}`] : []),
    ...(requestsStr ? [`Special Requests: ${requestsStr}`] : []),
    `Status: ${cfg.label}`,
    '',
    'Guest Instructions:',
    ...cfg.instructions.map((line) => `- ${line}`),
    '',
    'NIGHTSPACE Bar & Lounge · 777 Obsidian Avenue, Metro Quarter',
    'Open Thu – Sun · 19:00 – 04:00 · Concierge: +1 (555) 010-7788',
  ];

  const bookingRowsHtml = [
    renderDetailRow('Reference', reservationRef, '#F4DF9B'),
    renderDetailRow('Guest Name', guestName),
    renderDetailRow('Enquiry Topic', enquiryTopic),
    renderDetailRow('Date', dateStr),
    renderDetailRow('Seating Time', timeStr),
    renderDetailRow('Party Size', guestsCount),
    renderDetailRow('Contact Phone', phoneStr),
    renderDetailRow('Special Requests', requestsStr),
    renderDetailRow('Booking Status', cfg.label, cfg.accent),
  ].join('');

  const instructionsHtml = cfg.instructions
    .map(
      (item) =>
        `<tr><td style="padding:4px 0;font-size:13px;line-height:1.55;color:#CFDAD4;"><span style="color:${cfg.accent};font-weight:700;padding-right:8px;">&bull;</span>${escapeHtml(
          item
        )}</td></tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(cfg.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#050706;color:#F6F3EB;font-family:Arial,Helvetica,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#050706;background-image:radial-gradient(circle at top center,#0E3024 0%,#050706 68%);padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#080D0B;border:1px solid #D8AA54;border-radius:18px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.75);">
          <!-- CONSISTENT LUXURY LOUNGE HEADER -->
          <tr>
            <td style="padding:28px 28px 24px;background-color:#091B14;background-image:linear-gradient(135deg,#060B09 0%,#0E2E21 52%,#091410 100%);border-bottom:1px solid rgba(216,170,84,0.42);text-align:center;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 12px;">
                <tr>
                  <td style="width:42px;height:42px;border-radius:50%;border:1.5px solid #D8AA54;background-color:#060908;text-align:center;vertical-align:middle;font-family:Georgia,serif;font-size:20px;font-weight:700;color:#F4DF9B;">
                    N
                  </td>
                </tr>
              </table>
              <div style="font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#D8AA54;font-weight:700;">
                NIGHTSPACE &bull; BAR &amp; LOUNGE
              </div>
              <div style="font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#93A69C;margin-top:4px;">
                777 Obsidian Avenue &middot; Private Concierge Desk
              </div>
            </td>
          </tr>

          <!-- DYNAMIC STATUS HERO -->
          <tr>
            <td style="padding:30px 28px 12px;text-align:center;background-color:#080D0B;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 16px;">
                <tr>
                  <td style="padding:7px 16px;border-radius:999px;background-color:${cfg.accentSurface};border:1px solid ${cfg.accentBorder};">
                    <span style="display:inline-block;width:20px;height:20px;line-height:20px;border-radius:50%;background-color:${cfg.accent};color:#050706;font-size:12px;font-weight:800;text-align:center;vertical-align:middle;margin-right:8px;">${cfg.icon}</span>
                    <span style="font-size:11px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:${cfg.accent};vertical-align:middle;">${escapeHtml(
                      cfg.label
                    )}</span>
                  </td>
                </tr>
              </table>
              <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:26px;line-height:1.25;font-weight:700;color:#F6F3EB;">
                ${escapeHtml(cfg.heading)}
              </h1>
              <p style="margin:0 auto;max-width:480px;font-size:14px;line-height:1.65;color:#CFDAD4;">
                Hello <strong style="color:#F4DF9B;">${escapeHtml(guestName)}</strong> &mdash; ${escapeHtml(cfg.message)}
              </p>
            </td>
          </tr>

          <!-- GLASS-STYLE BOOKING DETAILS CARD -->
          <tr>
            <td style="padding:18px 28px 10px;background-color:#080D0B;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0C1914;background-image:linear-gradient(160deg,rgba(20,56,42,0.55) 0%,rgba(6,10,9,0.92) 100%);border:1px solid rgba(216,170,84,0.38);border-top:2px solid ${cfg.accent};border-radius:14px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <div style="font-size:10px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:#D8AA54;margin-bottom:8px;">
                      ${escapeHtml(cfg.kindLabel)} Summary
                    </div>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      ${bookingRowsHtml}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- RELEVANT CUSTOMER INSTRUCTIONS -->
          <tr>
            <td style="padding:12px 28px 28px;background-color:#080D0B;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${cfg.accentSurface};border:1px solid ${cfg.accentBorder};border-radius:12px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <div style="font-size:10px;font-weight:700;letter-spacing:2.2px;text-transform:uppercase;color:${cfg.accent};margin-bottom:8px;">
                      Important Guest Information
                    </div>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      ${instructionsHtml}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CONSISTENT LUXURY FOOTER -->
          <tr>
            <td style="padding:22px 28px;background-color:#050807;border-top:1px solid rgba(216,170,84,0.28);text-align:center;">
              <div style="font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#D8AA54;">
                NIGHTSPACE Bar &amp; Lounge
              </div>
              <div style="font-size:12px;color:#93A69C;margin-top:6px;line-height:1.5;">
                777 Obsidian Avenue, Metro Quarter &middot; Thu &ndash; Sun, 19:00 &ndash; 04:00<br />
                Concierge Line: +1 (555) 010-7788 &middot; concierge@nightspace.demo
              </div>
              <div style="font-size:10px;color:#62736A;margin-top:10px;">
                This concierge notification was generated automatically for your NIGHTSPACE record.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject: cfg.subject, statusKey: cfg.key, accent: cfg.accent, text: textParts.join('\n'), html };
}

function sendViaSmtpTls({ host, port, user, pass, from, to, subject, text, html }) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host, port, rejectUnauthorized: true }, () => {});
    let buffer = '';
    let step = 0;

    const boundary = `----ns_${Date.now()}`;
    const safeSubject = subject.replace(/[\r\n]+/g, ' ');
    const safeTo = to.replace(/[\r\n<>]+/g, '');
    const safeFrom = from.replace(/[\r\n]+/g, ' ');

    const toBase64Wrapped = (str) =>
      (Buffer.from(str, 'utf8').toString('base64').match(/.{1,76}/g) || []).join('\r\n');

    const mimeMessage = [
      `From: ${safeFrom}`,
      `To: <${safeTo}>`,
      `Subject: ${safeSubject}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      toBase64Wrapped(text),
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      toBase64Wrapped(html),
      `--${boundary}--`,
      '.',
    ].join('\r\n');

    const commands = [
      `EHLO localhost`,
      `AUTH LOGIN`,
      Buffer.from(user, 'utf8').toString('base64'),
      Buffer.from(pass, 'utf8').toString('base64'),
      `MAIL FROM:<${user}>`,
      `RCPT TO:<${safeTo}>`,
      `DATA`,
      mimeMessage,
      `QUIT`,
    ];

    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error('SMTP connection timed out.'));
    }, 15000);

    socket.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\r\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line) continue;
        // Multi-line SMTP response ends when char 3 is space (not '-')
        if (line.length >= 4 && line[3] === '-') continue;

        const code = parseInt(line.slice(0, 3), 10);
        if (Number.isNaN(code) || code >= 400) {
          clearTimeout(timer);
          socket.destroy();
          reject(new Error(`SMTP error: ${line}`));
          return;
        }

        if (step < commands.length) {
          socket.write(`${commands[step]}\r\n`);
          step += 1;
        } else {
          clearTimeout(timer);
          socket.end();
          resolve({ provider: 'gmail-smtp' });
          return;
        }
      }
    });
  });
}

export async function dispatchGuestEmail(env, payload) {
  const to = String(payload.toEmail || '').trim();
  if (!to || !to.includes('@')) {
    return { sent: false, configured: true, message: 'Invalid guest email address.' };
  }

  const { subject, text, html } = buildGuestNotificationEmail(payload);

  // 1. Optional Resend HTTPS API (if RESEND_API_KEY is configured in .env)
  const resendKey = (env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    const from = (env.MAIL_FROM || 'NIGHTSPACE Bar & Lounge <onboarding@resend.dev>').trim();
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
    });
    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(body?.message || 'Resend email delivery failed.');
    }
    return { sent: true, configured: true, provider: 'resend', id: body?.id || null };
  }

  // 2. Optional Gmail SMTP over TLS (if MAIL_USER & MAIL_APP_PASSWORD are set in .env)
  const mailUser = (env.MAIL_USER || '').trim();
  const mailPass = (env.MAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim();
  if (mailUser && mailPass) {
    const host = (env.SMTP_HOST || 'smtp.gmail.com').trim();
    const port = Number(env.SMTP_PORT || 465);
    const from = (env.MAIL_FROM || `NIGHTSPACE Bar & Lounge <${mailUser}>`).trim();
    await sendViaSmtpTls({ host, port, user: mailUser, pass: mailPass, from, to, subject, text, html });
    return { sent: true, configured: true, provider: 'gmail-smtp' };
  }

  return {
    sent: false,
    configured: false,
    subject,
    text,
    message: 'Add MAIL_USER & MAIL_APP_PASSWORD (Gmail App Password) or RESEND_API_KEY to .env to auto-send emails.',
  };
}

export async function dispatchOtpEmail(env, { toEmail, guestName, phone, code, mode = 'login' }) {
  const to = String(toEmail || '').trim();
  if (!to || !to.includes('@')) {
    return { sent: false, configured: true, message: 'A valid email address is required to receive OTP.' };
  }

  const safeName = escapeHtml(guestName || 'Guest');
  const safeCode = escapeHtml(code);
  const safePhone = escapeHtml(phone || '');
  const actionLabel = mode === 'signup' ? 'Account Verification' : 'Member Sign In';
  const subject = `${code} is your NIGHTSPACE ${actionLabel} OTP`;

  const text = [
    `Hello ${guestName || 'Guest'},`,
    '',
    `Your NIGHTSPACE 6-digit verification code is: ${code}`,
    safePhone ? `Linked Phone: ${phone}` : '',
    '',
    'This code is valid for 5 minutes. Do not share it with anyone.',
    '',
    'NIGHTSPACE Bar & Lounge',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
  <div style="background:#060908;padding:32px 16px;font-family:Georgia,serif;color:#F6F3EB;">
    <div style="max-width:520px;margin:0 auto;background:#0D241C;border:1px solid #D8AA54;border-radius:16px;overflow:hidden;">
      <div style="padding:22px 26px;border-bottom:1px solid rgba(216,170,84,0.28);background:#060908;">
        <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#D8AA54;font-family:Arial,sans-serif;font-weight:700;">NIGHTSPACE BAR &amp; LOUNGE</div>
        <h1 style="margin:8px 0 0;font-size:22px;color:#F6F3EB;">${escapeHtml(actionLabel)} Code</h1>
      </div>
      <div style="padding:24px 26px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#E5E8E6;">
        <p style="margin:0 0 14px;">Hello <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 18px;">Use this one-time verification code to complete your NIGHTSPACE sign-in:</p>
        <div style="background:#060908;border:1px solid rgba(216,170,84,0.5);border-radius:12px;padding:18px;text-align:center;margin-bottom:18px;">
          <div style="font-size:30px;font-weight:700;letter-spacing:8px;color:#F4DF9B;">${safeCode}</div>
          ${safePhone ? `<div style="margin-top:8px;font-size:12px;color:#B8C2BC;">Phone: ${safePhone}</div>` : ''}
        </div>
        <p style="margin:0;font-size:12px;color:#B8C2BC;">Valid for 5 minutes. If you did not request this code, you can safely ignore this email.</p>
      </div>
    </div>
  </div>`;

  const resendKey = (env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    const from = (env.MAIL_FROM || 'NIGHTSPACE Bar & Lounge <onboarding@resend.dev>').trim();
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
    });
    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(body?.message || 'Resend OTP email delivery failed.');
    }
    return { sent: true, configured: true, provider: 'resend' };
  }

  const mailUser = (env.MAIL_USER || '').trim();
  const mailPass = (env.MAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim();
  if (mailUser && mailPass) {
    const host = (env.SMTP_HOST || 'smtp.gmail.com').trim();
    const port = Number(env.SMTP_PORT || 465);
    const from = (env.MAIL_FROM || `NIGHTSPACE Bar & Lounge <${mailUser}>`).trim();
    await sendViaSmtpTls({ host, port, user: mailUser, pass: mailPass, from, to, subject, text, html });
    return { sent: true, configured: true, provider: 'gmail-smtp' };
  }

  return {
    sent: false,
    configured: false,
    message: 'Email OTP service is not configured in .env.',
  };
}
