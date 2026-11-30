export async function verifyAdminJwt(authHeader, env = process.env) {
  const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const supabaseKey =
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.VITE_SUPABASE_ANON_KEY ||
    env.SUPABASE_ANON_KEY;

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
