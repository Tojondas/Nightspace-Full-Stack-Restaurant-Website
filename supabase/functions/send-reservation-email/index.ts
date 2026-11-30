// Supabase Edge Function for production NIGHTSPACE reservation/enquiry guest email notifications
// @ts-ignore Deno URL import for Supabase Edge runtime
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isValidEmail(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const email = value.trim();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: corsHeaders,
  });
}

const RESERVATION_STATUS_CONFIG: Record<
  string,
  {
    key: string;
    label: string;
    icon: string;
    accent: string;
    accentBorder: string;
    accentSurface: string;
    subjectPrefix: string;
    heading: string;
    message: string;
    instructions: string[];
  }
> = {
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

const ENQUIRY_STATUS_CONFIG: Record<string, (typeof RESERVATION_STATUS_CONFIG)['confirmed']> = {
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
    instructions: ['Need further assistance later? Reach out anytime via our Contact page or concierge phone line.'],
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

function renderDetailRow(label: string, value: string, accentColor?: string) {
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

function buildEmailContent(body: Record<string, unknown>) {
  const kind = body.kind === 'enquiry' ? 'enquiry' : 'reservation';
  const rawStatus = String(body.status || 'pending').toLowerCase().trim();

  let cfg: (typeof RESERVATION_STATUS_CONFIG)['confirmed'];
  let subject: string;
  let kindLabel: string;
  if (kind === 'enquiry') {
    cfg = ENQUIRY_STATUS_CONFIG[rawStatus] || ENQUIRY_STATUS_CONFIG.new;
    const topic = body.subject ? String(body.subject).trim() : 'Concierge Enquiry';
    subject = `${cfg.subjectPrefix} — ${topic}`;
    kindLabel = 'Concierge Enquiry';
  } else {
    let key = 'pending';
    if (rawStatus === 'confirmed' || rawStatus === 'reviewed' || rawStatus === 'received') key = 'confirmed';
    else if (rawStatus === 'rejected' || rawStatus === 'declined') key = 'rejected';
    else if (rawStatus === 'cancelled' || rawStatus === 'archived' || rawStatus === 'deleted') key = 'cancelled';
    cfg = RESERVATION_STATUS_CONFIG[key];
    subject = `${cfg.subjectPrefix}${body.date ? ` (${String(body.date)})` : ''}`;
    kindLabel = 'Table Reservation';
  }

  const guestName = String(body.guestName || 'Valued Guest').trim();
  const reservationRef = body.reservationId ? `NS-${String(body.reservationId).padStart(4, '0')}` : '';
  const dateStr = body.date ? String(body.date) : '';
  const timeStr = body.time ? String(body.time) : '';
  const guestsCount = body.guests ? `${Number(body.guests)} Guests` : '';
  const phoneStr = body.phone ? String(body.phone) : '';
  const requestsStr = body.requests ? String(body.requests) : '';
  const enquiryTopic = body.subject ? String(body.subject) : '';

  const text = [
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
  ].join('\n');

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
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#050706;color:#F6F3EB;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#050706;background-image:radial-gradient(circle at top center,#0E3024 0%,#050706 68%);padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#080D0B;border:1px solid #D8AA54;border-radius:18px;overflow:hidden;">
          <tr>
            <td style="padding:28px 28px 24px;background-color:#091B14;background-image:linear-gradient(135deg,#060B09 0%,#0E2E21 52%,#091410 100%);border-bottom:1px solid rgba(216,170,84,0.42);text-align:center;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 12px;">
                <tr>
                  <td style="width:42px;height:42px;border-radius:50%;border:1.5px solid #D8AA54;background-color:#060908;text-align:center;vertical-align:middle;font-family:Georgia,serif;font-size:20px;font-weight:700;color:#F4DF9B;">N</td>
                </tr>
              </table>
              <div style="font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#D8AA54;font-weight:700;">NIGHTSPACE &bull; BAR &amp; LOUNGE</div>
              <div style="font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#93A69C;margin-top:4px;">777 Obsidian Avenue &middot; Private Concierge Desk</div>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 28px 12px;text-align:center;background-color:#080D0B;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 16px;">
                <tr>
                  <td style="padding:7px 16px;border-radius:999px;background-color:${cfg.accentSurface};border:1px solid ${cfg.accentBorder};">
                    <span style="display:inline-block;width:20px;height:20px;line-height:20px;border-radius:50%;background-color:${cfg.accent};color:#050706;font-size:12px;font-weight:800;text-align:center;vertical-align:middle;margin-right:8px;">${cfg.icon}</span>
                    <span style="font-size:11px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:${cfg.accent};vertical-align:middle;">${escapeHtml(cfg.label)}</span>
                  </td>
                </tr>
              </table>
              <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:26px;line-height:1.25;font-weight:700;color:#F6F3EB;">${escapeHtml(cfg.heading)}</h1>
              <p style="margin:0 auto;max-width:480px;font-size:14px;line-height:1.65;color:#CFDAD4;">Hello <strong style="color:#F4DF9B;">${escapeHtml(guestName)}</strong> &mdash; ${escapeHtml(cfg.message)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px 10px;background-color:#080D0B;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0C1914;border:1px solid rgba(216,170,84,0.38);border-top:2px solid ${cfg.accent};border-radius:14px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <div style="font-size:10px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:#D8AA54;margin-bottom:8px;">${escapeHtml(kindLabel)} Summary</div>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${bookingRowsHtml}</table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 28px 28px;background-color:#080D0B;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${cfg.accentSurface};border:1px solid ${cfg.accentBorder};border-radius:12px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <div style="font-size:10px;font-weight:700;letter-spacing:2.2px;text-transform:uppercase;color:${cfg.accent};margin-bottom:8px;">Important Guest Information</div>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${instructionsHtml}</table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 28px;background-color:#050807;border-top:1px solid rgba(216,170,84,0.28);text-align:center;">
              <div style="font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#D8AA54;">NIGHTSPACE Bar &amp; Lounge</div>
              <div style="font-size:12px;color:#93A69C;margin-top:6px;line-height:1.5;">777 Obsidian Avenue, Metro Quarter &middot; Thu &ndash; Sun, 19:00 &ndash; 04:00<br />Concierge Line: +1 (555) 010-7788 &middot; concierge@nightspace.demo</div>
              <div style="font-size:10px;color:#62736A;margin-top:10px;">This concierge notification was generated automatically for your NIGHTSPACE record.</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ sent: false, message: 'Method not allowed.' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey =
      Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const resendKey = Deno.env.get('RESEND_API_KEY') ?? '';
    const mailFrom = Deno.env.get('MAIL_FROM') ?? 'NIGHTSPACE Bar & Lounge <onboarding@resend.dev>';

    if (!authHeader || !supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ sent: false, message: 'Unauthorized.' }, 401);
    }

    const client = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await client.auth.getUser();
    if (userErr || !userData?.user) {
      return jsonResponse({ sent: false, message: 'Invalid session.' }, 401);
    }

    const { data: adminRow, error: adminError } = await client
      .from('admins')
      .select('role, is_active')
      .eq('user_id', userData.user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (adminError) {
      return jsonResponse({ sent: false, message: 'Unable to verify administrator access.' }, 403);
    }

    if (!adminRow || !['superadmin', 'manager'].includes(adminRow.role)) {
      return jsonResponse({ sent: false, message: 'Forbidden: active admin required.' }, 403);
    }

    let rawBody: Record<string, unknown>;
    try {
      rawBody = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ sent: false, message: 'Request body must be valid JSON.' }, 400);
    }
    let enrichedBody: Record<string, unknown> = { ...rawBody };
    const dataClient = supabaseServiceKey
      ? createClient(supabaseUrl, supabaseServiceKey)
      : client;

    if (rawBody.kind !== 'enquiry' && rawBody.reservationId) {
      const { data: row } = await dataClient
        .from('reservations')
        .select('*')
        .eq('id', rawBody.reservationId)
        .maybeSingle();
      if (row) {
        enrichedBody = {
          ...enrichedBody,
          reservationId: row.id,
          toEmail: row.email || enrichedBody.toEmail,
          guestName: row.full_name || enrichedBody.guestName,
          date: row.reservation_date || enrichedBody.date,
          time: row.reservation_time || enrichedBody.time,
          guests: row.guests || enrichedBody.guests,
          phone: row.phone || enrichedBody.phone,
          requests: row.special_requests ?? enrichedBody.requests,
          status: enrichedBody.status || row.status,
        };
      }
    }

    if (rawBody.kind === 'enquiry' && rawBody.enquiryId) {
      const { data: row } = await dataClient
        .from('enquiries')
        .select('*')
        .eq('id', rawBody.enquiryId)
        .maybeSingle();
      if (row) {
        enrichedBody = {
          ...enrichedBody,
          toEmail: row.email || enrichedBody.toEmail,
          guestName: row.name || enrichedBody.guestName,
          subject: row.subject || enrichedBody.subject,
          status: enrichedBody.status || row.status,
        };
      }
    }

    const toEmail = typeof enrichedBody.toEmail === 'string'
      ? enrichedBody.toEmail.trim()
      : '';
    if (!isValidEmail(toEmail)) {
      return jsonResponse(
        { sent: false, configured: true, message: 'Valid guest email required.' },
        400
      );
    }

    if (!resendKey) {
      return jsonResponse({
        sent: false,
        configured: false,
        message: 'RESEND_API_KEY secret not set in Edge Function.',
      });
    }

    const { subject, text, html } = buildEmailContent(enrichedBody);

    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: mailFrom, to: [toEmail], subject, text, html }),
    });
    const out = await resp.json().catch(() => ({}));

    return jsonResponse(
      {
        sent: resp.ok,
        configured: true,
        provider: 'resend',
        id: out?.id || null,
        message: resp.ok ? `Email sent to ${toEmail}.` : out?.message || 'Resend API returned an error.',
      },
      resp.ok ? 200 : 502
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected Edge Function error.';
    return jsonResponse({ sent: false, configured: true, message }, 500);
  }
});
