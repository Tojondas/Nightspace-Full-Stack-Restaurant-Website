import { verifyAdminJwt } from '../server/adminAuth.js';
import { dispatchGuestEmail } from '../server/mailService.js';

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw || '{}');
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ sent: false, message: 'Method not allowed.' }));
    return;
  }

  try {
    const auth = await verifyAdminJwt(req.headers.authorization, process.env);
    if (!auth.ok) {
      res.statusCode = auth.status;
      res.end(JSON.stringify({ sent: false, message: auth.message }));
      return;
    }

    const body = await readJsonBody(req);
    let enrichedPayload = { ...body };

    if (body.kind !== 'enquiry' && body.reservationId && auth.supabaseUrl && auth.supabaseKey) {
      try {
        const dbResp = await fetch(
          `${auth.supabaseUrl}/rest/v1/reservations?id=eq.${encodeURIComponent(body.reservationId)}&select=*`,
          {
            headers: { apikey: auth.supabaseKey, Authorization: req.headers.authorization },
          }
        );
        if (dbResp.ok) {
          const rows = await dbResp.json();
          const row = Array.isArray(rows) ? rows[0] : null;
          if (row) {
            enrichedPayload = {
              ...enrichedPayload,
              reservationId: row.id,
              toEmail: row.email || enrichedPayload.toEmail,
              guestName: row.full_name || enrichedPayload.guestName,
              date: row.reservation_date || enrichedPayload.date,
              time: row.reservation_time || enrichedPayload.time,
              guests: row.guests || enrichedPayload.guests,
              phone: row.phone || enrichedPayload.phone,
              requests: row.special_requests ?? enrichedPayload.requests,
              status: enrichedPayload.status || row.status,
            };
          }
        }
      } catch {
        // Fall back to request body fields
      }
    }

    const result = await dispatchGuestEmail(process.env, enrichedPayload);
    res.statusCode = 200;
    res.end(JSON.stringify(result));
  } catch (err) {
    res.statusCode = 500;
    res.end(JSON.stringify({ sent: false, configured: true, message: err.message || 'Email failed.' }));
  }
}
