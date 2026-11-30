import { dispatchGuestEmail } from '../server/mailService.js';

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw || '{}');
}

async function verifyAdminJwt(authHeader) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;

  if (!authHeader || !authHeader.startsWith('Bearer ') || !supabaseUrl || !supabaseKey) {
    return { ok: false, status: 401, message: 'Authentication token required.' };
  }
  const token = authHeader.slice(7).trim();
  if (!token) return { ok: false, status: 401, message: 'Empty authentication token.' };

  const userResp = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` },
  });
  if (!userResp.ok) {
    return { ok: false, status: 401, message: 'Invalid or expired admin session.' };
  }
  const user = await userResp.json();
  if (!user?.id) {
    return { ok: false, status: 401, message: 'Unable to verify user identity.' };
  }

  const adminResp = await fetch(
    `${supabaseUrl}/rest/v1/admins?user_id=eq.${encodeURIComponent(user.id)}&is_active=eq.true&select=id,role,email`,
    {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` },
    }
  );
  if (!adminResp.ok) {
    return { ok: false, status: 403, message: 'Admin authorization check failed.' };
  }
  const rows = await adminResp.json();
  const record = Array.isArray(rows) ? rows[0] : null;
  if (!record || !['superadmin', 'manager'].includes(record.role)) {
    return { ok: false, status: 403, message: 'Forbidden: active admin role required.' };
  }

  return { ok: true, admin: record, supabaseUrl, supabaseKey };
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ sent: false, message: 'Method not allowed.' }));
    return;
  }

  try {
    const auth = await verifyAdminJwt(req.headers.authorization);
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
