import {
  CATEGORIES as FALLBACK_CATEGORIES,
  EVENTS as FALLBACK_EVENTS,
  GALLERY_ITEMS as FALLBACK_GALLERY,
  MENU_ITEMS as FALLBACK_MENU,
} from '../data/fallbackData';
import { getAdminRedirectUrl } from '../config/appMode';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

function assertSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Check your .env file.');
  }
}

export async function checkBackendHealth() {
  if (!isSupabaseConfigured || !supabase) {
    return { connected: false, data: null };
  }
  try {
    const { error } = await supabase.from('categories').select('id').limit(1);
    if (error) return { connected: false, data: null };
    return { connected: true, data: { provider: 'supabase' } };
  } catch {
    return { connected: false, data: null };
  }
}

export async function fetchCategories(fallback = FALLBACK_CATEGORIES) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: fallback, source: 'fallback' };
  }
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, description, sort_order')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });
    if (error) throw error;
    return { data: data?.length ? data : fallback, source: 'supabase' };
  } catch {
    return { data: fallback, source: 'fallback' };
  }
}

export async function fetchMenuItems(fallback = FALLBACK_MENU) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: fallback, source: 'fallback' };
  }
  try {
    const { data, error } = await supabase
      .from('menu_items_with_category')
      .select('*')
      .order('is_featured', { ascending: false })
      .order('id', { ascending: true });
    if (error) throw error;
    return { data: data?.length ? data : fallback, source: 'supabase' };
  } catch {
    return { data: fallback, source: 'fallback' };
  }
}

export async function fetchEvents(fallback = FALLBACK_EVENTS) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: fallback, source: 'fallback' };
  }
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: true })
      .order('id', { ascending: true });
    if (error) throw error;
    return { data: data?.length ? data : fallback, source: 'supabase' };
  } catch {
    return { data: fallback, source: 'fallback' };
  }
}

export async function fetchGallery(fallback = FALLBACK_GALLERY) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: fallback, source: 'fallback' };
  }
  try {
    const { data, error } = await supabase
      .from('gallery')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: false });
    if (error) throw error;
    return { data: data?.length ? data : fallback, source: 'supabase' };
  } catch {
    return { data: fallback, source: 'fallback' };
  }
}

export async function submitReservation(payload) {
  assertSupabase();
  const row = {
    full_name: String(payload.full_name || '').trim(),
    email: String(payload.email || '').trim(),
    phone: String(payload.phone || '').trim(),
    reservation_date: payload.reservation_date,
    reservation_time: String(payload.reservation_time || '').trim(),
    guests: Number(payload.guests) || 2,
    special_requests: payload.special_requests ? String(payload.special_requests).trim() : null,
    status: 'pending',
  };

  // Do NOT chain .select(): anon visitors have INSERT-only RLS on reservations
  const { error } = await supabase.from('reservations').insert([row]);
  if (error) throw new Error(error.message);

  // Best-effort link to signed-in guest account booking history
  try {
    if (typeof window !== 'undefined') {
      const norm = normalizePhoneNumber(row.phone);
      const localKey = 'nightspace_guest_bookings';
      const existing = JSON.parse(window.localStorage.getItem(localKey) || '[]');
      const next = [{ ...row, id: `local_${Date.now()}`, phone: norm, created_at: new Date().toISOString() }, ...existing].slice(0, 30);
      window.localStorage.setItem(localKey, JSON.stringify(next));
      const token = window.localStorage.getItem('nightspace_guest_token');
      if (token && import.meta.env.DEV) {
        await fetch('/__customer-bookings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(row),
        });
      }
    }
  } catch {
    // Non-blocking
  }

  return {
    success: true,
    mode: 'supabase',
    message: 'Table reservation enquiry received! Our concierge team will review your request shortly.',
  };
}

export async function submitEnquiry(payload) {
  assertSupabase();
  const row = {
    name: String(payload.name || '').trim(),
    email: String(payload.email || '').trim(),
    phone: payload.phone ? String(payload.phone).trim() : null,
    subject: String(payload.subject || 'General Enquiry').trim(),
    event_id: payload.event_id ? Number(payload.event_id) : null,
    message: String(payload.message || '').trim(),
    status: 'new',
  };

  // Do NOT chain .select(): anon visitors have INSERT-only RLS on enquiries
  const { error } = await supabase.from('enquiries').insert([row]);
  if (error) throw new Error(error.message);

  return {
    success: true,
    mode: 'supabase',
    message: 'Thank you! Your enquiry has been saved securely to NIGHTSPACE concierge.',
  };
}

// ======================================================
// Supabase Auth & Admin Operations (RLS + RBAC Enforced)
// ======================================================

const ALLOWED_ADMIN_ROLES = new Set(['superadmin', 'manager']);

function getAllowedEmailSet() {
  const raw = (import.meta.env.VITE_ADMIN_ALLOWED_EMAILS || '').trim();
  if (!raw) return null;
  const list = raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.length ? new Set(list) : null;
}

function isEmailAllowedByConfig(email) {
  const allowed = getAllowedEmailSet();
  if (!allowed) return true;
  return allowed.has(String(email || '').trim().toLowerCase());
}

async function verifyActiveAdmin(user) {
  if (!user?.id) return null;
  const userEmail = String(user.email || '').trim().toLowerCase();
  if (!userEmail || !isEmailAllowedByConfig(userEmail)) {
    return null;
  }

  const { data, error } = await supabase
    .from('admins')
    .select('id, user_id, email, full_name, role, is_active')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  if (!ALLOWED_ADMIN_ROLES.has(data.role)) return null;
  if (String(data.email || '').trim().toLowerCase() !== userEmail) return null;

  return data;
}

async function requireActiveAdminRole(allowedRoles = ALLOWED_ADMIN_ROLES) {
  assertSupabase();
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.user) {
    throw new Error('Authentication required. Please sign in as an authorized administrator.');
  }

  const adminRecord = await verifyActiveAdmin(session.user);
  if (!adminRecord || !allowedRoles.has(adminRecord.role)) {
    await supabase.auth.signOut();
    throw new Error('Forbidden: administrator role required for this operation.');
  }

  return adminRecord;
}

export async function adminLogin(email, password) {
  assertSupabase();
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!isEmailAllowedByConfig(normalizedEmail)) {
    throw new Error('Access denied: this email address is not authorized for admin access.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password: String(password || ''),
  });
  if (error) throw new Error(error.message);
  if (!data?.user) throw new Error('Unable to sign in.');

  const adminRecord = await verifyActiveAdmin(data.user);
  if (!adminRecord) {
    await supabase.auth.signOut();
    throw new Error('Access denied: this user is not an active NIGHTSPACE administrator.');
  }

  return {
    success: true,
    message: `Welcome back, ${adminRecord.full_name}.`,
    admin: adminRecord,
  };
}

export async function adminLoginWithGoogle() {
  assertSupabase();
  const redirectTo = getAdminRedirectUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) throw new Error(error.message);
  return { success: true, url: data?.url || null };
}

export async function adminLogout() {
  if (!isSupabaseConfigured || !supabase) return { success: true };
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function adminSession() {
  if (!isSupabaseConfigured || !supabase) {
    return { success: true, authenticated: false, admin: null, deniedEmail: null };
  }
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.user) {
    return { success: true, authenticated: false, admin: null, deniedEmail: null };
  }

  const adminRecord = await verifyActiveAdmin(session.user);
  if (!adminRecord) {
    const deniedEmail = session.user.email || 'unknown account';
    await supabase.auth.signOut();
    return { success: true, authenticated: false, admin: null, deniedEmail };
  }

  return { success: true, authenticated: true, admin: adminRecord, deniedEmail: null };
}

export function subscribeAdminAuth(onSessionChange) {
  if (!isSupabaseConfigured || !supabase) return () => {};
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_OUT' || !session?.user) {
      onSessionChange({ authenticated: false, admin: null, deniedEmail: null });
      return;
    }
    try {
      const adminRecord = await verifyActiveAdmin(session.user);
      if (!adminRecord) {
        const deniedEmail = session.user.email || 'unknown account';
        await supabase.auth.signOut();
        onSessionChange({ authenticated: false, admin: null, deniedEmail });
        return;
      }
      onSessionChange({ authenticated: true, admin: adminRecord, deniedEmail: null });
    } catch (err) {
      onSessionChange({ authenticated: false, admin: null, error: err.message });
    }
  });
  return () => subscription?.unsubscribe();
}

export async function adminGetReservations() {
  await requireActiveAdminRole();
  const { data, error } = await supabase
    .from('reservations')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return { success: true, data: data || [] };
}

export async function adminUpdateReservation(id, status) {
  await requireActiveAdminRole();
  const { error } = await supabase.from('reservations').update({ status }).eq('id', id);
  if (error) {
    const msg = String(error.message || '').toLowerCase();
    // Preserve functionality when legacy DB check constraint only allows pending/reviewed/archived
    if (status === 'rejected' && (error.code === '23514' || msg.includes('check'))) {
      const { error: fallbackErr } = await supabase.from('reservations').update({ status: 'archived' }).eq('id', id);
      if (fallbackErr) throw new Error(fallbackErr.message);
      return { success: true, persistedStatus: 'archived', requestedStatus: 'rejected' };
    }
    throw new Error(error.message);
  }
  return { success: true, persistedStatus: status, requestedStatus: status };
}

export async function adminDeleteReservation(id) {
  await requireActiveAdminRole();
  const { error } = await supabase.from('reservations').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function adminCreateMenuItem(item) {
  await requireActiveAdminRole();
  const payload = {
    category_id: Number(item.category_id),
    name: String(item.name || '').trim(),
    description: String(item.description || '').trim(),
    price: Number(item.price),
    image_url: String(item.image_url || '/images/drink-nebula-martini.jpg').trim(),
    badge: item.badge ? String(item.badge).trim() : null,
    ingredients: item.ingredients ? String(item.ingredients).trim() : null,
    taste_profile: item.taste_profile ? String(item.taste_profile).trim() : null,
    is_featured: Boolean(item.is_featured),
    is_available: item.is_available !== undefined ? Boolean(item.is_available) : true,
  };
  const { data, error } = await supabase.from('menu_items').insert([payload]).select('id').single();
  if (error) throw new Error(error.message);
  return { success: true, id: data.id };
}

export async function adminUpdateMenuItem(item) {
  await requireActiveAdminRole();
  const payload = {
    category_id: Number(item.category_id),
    name: String(item.name || '').trim(),
    description: String(item.description || '').trim(),
    price: Number(item.price),
    image_url: String(item.image_url || '').trim(),
    badge: item.badge ? String(item.badge).trim() : null,
    ingredients: item.ingredients ? String(item.ingredients).trim() : null,
    taste_profile: item.taste_profile ? String(item.taste_profile).trim() : null,
    is_featured: Boolean(item.is_featured),
    is_available: item.is_available !== undefined ? Boolean(item.is_available) : true,
  };
  const { error } = await supabase.from('menu_items').update(payload).eq('id', item.id);
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function adminDeleteMenuItem(id) {
  await requireActiveAdminRole();
  const { error } = await supabase.from('menu_items').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function adminCreateEvent(ev) {
  await requireActiveAdminRole();
  const payload = {
    title: String(ev.title || '').trim(),
    event_date: ev.event_date,
    event_time: String(ev.event_time || '').trim(),
    category: String(ev.category || '').trim(),
    dj_or_act: ev.dj_or_act ? String(ev.dj_or_act).trim() : null,
    description: String(ev.description || '').trim(),
    image_url: String(ev.image_url || '/images/exp-dj-nights.jpg').trim(),
    status: ev.status || 'upcoming',
  };
  const { data, error } = await supabase.from('events').insert([payload]).select('id').single();
  if (error) throw new Error(error.message);
  return { success: true, id: data.id };
}

export async function adminUpdateEvent(ev) {
  await requireActiveAdminRole();
  const payload = {
    title: String(ev.title || '').trim(),
    event_date: ev.event_date,
    event_time: String(ev.event_time || '').trim(),
    category: String(ev.category || '').trim(),
    dj_or_act: ev.dj_or_act ? String(ev.dj_or_act).trim() : null,
    description: String(ev.description || '').trim(),
    image_url: String(ev.image_url || '/images/exp-dj-nights.jpg').trim(),
    status: ev.status || 'upcoming',
  };
  const { error } = await supabase.from('events').update(payload).eq('id', ev.id);
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function adminDeleteEvent(id) {
  await requireActiveAdminRole();
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { success: true };
}

const ALLOWED_UPLOAD_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadAdminImage(file) {
  await requireActiveAdminRole();
  if (!file) throw new Error('Please select an image file.');
  const ext = ALLOWED_UPLOAD_MIME[file.type];
  if (!ext) {
    throw new Error('Only JPG, PNG, WebP, and GIF images are supported.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const cleanBase =
    String(file.name || 'photo')
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40) || 'photo';
  const fileName = `${Date.now()}-${cleanBase}.${ext}`;

  // 1. Try Supabase Storage bucket ('nightspace-media') first so cloud hosting works automatically
  try {
    const { error: uploadError } = await supabase.storage
      .from('nightspace-media')
      .upload(fileName, file, { contentType: file.type, upsert: false });

    if (!uploadError) {
      const { data: pub } = supabase.storage.from('nightspace-media').getPublicUrl(fileName);
      if (pub?.publicUrl) {
        return { success: true, url: pub.publicUrl, storage: 'supabase' };
      }
    }
  } catch {
    // Fall through cleanly to authenticated dev upload middleware if bucket isn't created yet
  }

  // 2. Fallback during local Vite dev: authenticated upload into /public/uploads/
  if (import.meta.env.DEV) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const dataBase64 = await readFileAsBase64(file);
    const resp = await fetch('/__admin-upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session?.access_token || ''}`,
      },
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type,
        dataBase64,
      }),
    });
    const resJson = await resp.json().catch(() => ({}));
    if (!resp.ok || !resJson?.url) {
      throw new Error(resJson?.message || 'Unable to upload photo.');
    }
    return { success: true, url: resJson.url, storage: 'local-dev' };
  }

  throw new Error(
    'Supabase Storage bucket "nightspace-media" is not configured yet. Run supabase/storage_migration.sql in your Supabase SQL Editor.'
  );
}

export async function adminCreateGalleryItem(item) {
  await requireActiveAdminRole();
  const payload = {
    title: String(item.title || '').trim(),
    category: String(item.category || 'Nightlife').trim(),
    image_url: String(item.image_url || '').trim(),
    caption: item.caption ? String(item.caption).trim() : null,
    aspect_ratio: item.aspect_ratio || 'square',
    sort_order: Number(item.sort_order) || 0,
  };
  const { data, error } = await supabase.from('gallery').insert([payload]).select('id').single();
  if (error) throw new Error(error.message);
  return { success: true, id: data.id };
}

export async function adminUpdateGalleryItem(item) {
  await requireActiveAdminRole();
  const payload = {
    title: String(item.title || '').trim(),
    category: String(item.category || 'Nightlife').trim(),
    image_url: String(item.image_url || '').trim(),
    caption: item.caption ? String(item.caption).trim() : null,
    aspect_ratio: item.aspect_ratio || 'square',
  };
  const { error } = await supabase.from('gallery').update(payload).eq('id', item.id);
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function adminDeleteGalleryItem(id) {
  await requireActiveAdminRole();
  const { error } = await supabase.from('gallery').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function adminGetEnquiries() {
  await requireActiveAdminRole();
  const { data, error } = await supabase
    .from('enquiries')
    .select('*, events(title)')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return {
    success: true,
    data: (data || []).map((row) => ({
      ...row,
      event_title: row.events?.title || null,
    })),
  };
}

export async function adminUpdateEnquiry(id, status) {
  await requireActiveAdminRole();
  const { error } = await supabase.from('enquiries').update({ status }).eq('id', id);
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function adminDeleteEnquiry(id) {
  await requireActiveAdminRole();
  const { error } = await supabase.from('enquiries').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { success: true };
}

export function buildGuestMailtoUrl({ kind = 'reservation', toEmail, guestName, date, time, guests, status, subject: enqSubject }) {
  const s = String(status || '').toLowerCase();
  let subject = 'NIGHTSPACE Bar & Lounge — Update';
  let line = 'Your NIGHTSPACE request status has been updated by our concierge team.';

  if (kind === 'reservation') {
    if (s === 'reviewed' || s === 'confirmed' || s === 'received') {
      subject = `Confirmed: NIGHTSPACE Table Reservation (${date || 'Upcoming Evening'})`;
      line = 'Thank you for choosing NIGHTSPACE Bar & Lounge. Your table reservation has been confirmed.';
    } else if (s === 'rejected' || s === 'declined') {
      subject = `Unable to Accommodate: NIGHTSPACE Table Reservation (${date || 'Update'})`;
      line =
        'Unfortunately we are unable to accommodate your requested seating date or table capacity. Please reach out for alternate dates or times.';
    } else if (s === 'archived' || s === 'cancelled' || s === 'deleted') {
      subject = `Cancelled: NIGHTSPACE Table Reservation (${date || 'Notice'})`;
      line = 'Your NIGHTSPACE table reservation has been cancelled. Please reach out anytime if you would like to reschedule.';
    } else {
      subject = `Pending: NIGHTSPACE Table Reservation`;
      line = 'We have received your NIGHTSPACE reservation details and are currently reviewing table availability.';
    }
  } else if (s === 'replied') {
    subject = `Re: ${enqSubject || 'Your NIGHTSPACE Concierge Enquiry'}`;
    line = 'Our NIGHTSPACE concierge team has reviewed and replied to your enquiry. Thank you for reaching out.';
  } else if (s === 'closed') {
    subject = `Closed: ${enqSubject || 'Your NIGHTSPACE Concierge Enquiry'}`;
    line = 'Your NIGHTSPACE concierge enquiry has been marked closed. Let us know anytime if you need further assistance.';
  } else {
    subject = `NIGHTSPACE Concierge Update: ${enqSubject || 'Enquiry'}`;
    line = `Our concierge team has updated your enquiry status to ${s.toUpperCase()}.`;
  }

  const bodyLines = [
    `Hello ${guestName || 'Guest'},`,
    '',
    line,
    ...(date ? [`Date: ${date}`] : []),
    ...(time ? [`Time: ${time}`] : []),
    ...(guests ? [`Party Size: ${guests} Guests`] : []),
    '',
    'Warm regards,',
    'NIGHTSPACE Bar & Lounge Concierge',
  ];

  return `mailto:${encodeURIComponent(String(toEmail || ''))}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    bodyLines.join('\n')
  )}`;
}

export async function adminSendGuestNotification(payload) {
  await requireActiveAdminRole();
  const toEmail = String(payload.toEmail || '').trim();
  const normalizedPayload = { ...payload, toEmail };
  const mailtoUrl = buildGuestMailtoUrl(normalizedPayload);

  if (!toEmail || !toEmail.includes('@')) {
    return { sent: false, configured: true, message: 'Guest record does not have a valid email address.', mailtoUrl };
  }

  // 1. Try authenticated Vercel Serverless / Vite SMTP mailer (/api/admin-send-email)
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const resp = await fetch('/api/admin-send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session?.access_token || ''}`,
      },
      body: JSON.stringify(normalizedPayload),
    });
    if (resp.status !== 404) {
      const out = await resp.json().catch(() => ({}));
      if (out?.sent) {
        return {
          sent: true,
          configured: true,
          provider: out.provider || 'gmail-smtp',
          message: `Email sent to ${toEmail}.`,
          mailtoUrl,
        };
      }
      if (out?.configured) {
        return {
          sent: false,
          configured: true,
          message: out?.message || 'Automatic email delivery failed on server.',
          mailtoUrl,
        };
      }
    }
  } catch {
    // Fall through cleanly to Edge Function fallback
  }

  // 2. Fallback: invoke deployed Supabase Edge Function (if Resend secret is configured there)
  try {
    const { data, error } = await supabase.functions.invoke('send-reservation-email', {
      body: normalizedPayload,
    });
    if (!error && data?.sent) {
      return {
        sent: true,
        configured: true,
        provider: data.provider || 'edge-function',
        message: `Email sent to ${toEmail}.`,
        mailtoUrl,
      };
    }
    return {
      sent: false,
      configured: Boolean(data?.configured),
      message: data?.message || error?.message || 'Supabase Edge Function send-reservation-email failed or is not deployed.',
      mailtoUrl,
    };
  } catch (err) {
    return {
      sent: false,
      configured: false,
      message: err?.message || 'Automatic email service requires the Supabase Edge Function send-reservation-email.',
      mailtoUrl,
    };
  }
}

// ======================================================
// Customer Phone OTP Account & Bookings + Admin Customer List
// ======================================================

const GUEST_TOKEN_KEY = 'nightspace_guest_token';
const GUEST_OTP_CHALLENGE_KEY = 'nightspace_otp_challenge';
const KNOWN_PROFILES_KEY = 'nightspace_known_profiles';

export function normalizePhoneNumber(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

export function getRememberedProfileByPhone(phone) {
  if (typeof window === 'undefined') return null;
  try {
    const norm = normalizePhoneNumber(phone);
    if (!norm) return null;
    const map = JSON.parse(window.localStorage.getItem(KNOWN_PROFILES_KEY) || '{}');
    return map[norm] || null;
  } catch {
    return null;
  }
}

function rememberProfile(customer) {
  if (typeof window === 'undefined' || !customer?.phone) return;
  try {
    const norm = normalizePhoneNumber(customer.phone);
    const map = JSON.parse(window.localStorage.getItem(KNOWN_PROFILES_KEY) || '{}');
    map[norm] = {
      fullName: customer.full_name || '',
      email: customer.email || '',
    };
    window.localStorage.setItem(KNOWN_PROFILES_KEY, JSON.stringify(map));
  } catch {
    // Non-blocking
  }
}

export async function customerSendPhoneOtp({ mode = 'signup', phone, fullName, email }) {
  const norm = normalizePhoneNumber(phone);
  if (norm.replace(/\D/g, '').length < 8) {
    throw new Error('Enter a valid phone number with country code (e.g. +919007773712).');
  }

  const remembered = getRememberedProfileByPhone(norm);
  const resolvedEmail = String(email || remembered?.email || '').trim();
  const resolvedName = String(fullName || remembered?.fullName || '').trim();

  if (!resolvedEmail || !resolvedEmail.includes('@')) {
    throw new Error('Please enter your email address so we can send your 6-digit OTP.');
  }

  const resp = await fetch('/api/customer-otp/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode, phone: norm, fullName: resolvedName, email: resolvedEmail }),
  });
  const out = await resp.json().catch(() => ({}));
  if (!resp.ok || !out?.success) {
    const err = new Error(out?.message || 'Unable to send verification OTP.');
    err.code = out?.code || 'OTP_ERROR';
    throw err;
  }

  if (typeof window !== 'undefined' && out.otpToken) {
    window.sessionStorage.setItem(GUEST_OTP_CHALLENGE_KEY, out.otpToken);
  }

  return {
    success: true,
    mode: 'email-otp',
    phone: out.phone,
    maskedEmail: out.maskedEmail,
    otpToken: out.otpToken,
    message: out.message || `Verification code sent to ${out.maskedEmail}.`,
  };
}

export async function customerVerifyPhoneOtp({ phone, otp, fullName, email, otpToken }) {
  const norm = normalizePhoneNumber(phone);
  const code = String(otp || '').trim();
  if (!code || code.length < 4) {
    throw new Error('Please enter the 6-digit verification code.');
  }

  const storedToken =
    otpToken ||
    (typeof window !== 'undefined' ? window.sessionStorage.getItem(GUEST_OTP_CHALLENGE_KEY) : '') ||
    '';

  const resp = await fetch('/api/customer-otp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ otpToken: storedToken, phone: norm, otp: code, fullName, email }),
  });
  const out = await resp.json().catch(() => ({}));
  if (!resp.ok || !out?.success) {
    throw new Error(out?.message || 'Invalid or expired OTP verification code.');
  }

  if (typeof window !== 'undefined') {
    if (out.token) window.localStorage.setItem(GUEST_TOKEN_KEY, out.token);
    window.sessionStorage.removeItem(GUEST_OTP_CHALLENGE_KEY);
    if (out.customer) rememberProfile(out.customer);
  }

  return { success: true, mode: 'email-otp', customer: out.customer };
}

export async function customerGetSession() {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(GUEST_TOKEN_KEY);
    if (token) {
      const resp = await fetch('/api/customer-session', {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
      const out = resp ? await resp.json().catch(() => null) : null;
      if (out?.authenticated && out.customer) {
        const localBookings = (() => {
          try {
            const all = JSON.parse(window.localStorage.getItem('nightspace_guest_bookings') || '[]');
            const norm = normalizePhoneNumber(out.customer.phone);
            return all.filter((b) => normalizePhoneNumber(b.phone) === norm);
          } catch {
            return [];
          }
        })();
        return {
          authenticated: true,
          customer: out.customer,
          bookings: out.bookings?.length ? out.bookings : localBookings,
        };
      }
      window.localStorage.removeItem(GUEST_TOKEN_KEY);
    }
  }

  return { authenticated: false, customer: null, bookings: [] };
}

export async function customerLogout() {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(GUEST_TOKEN_KEY);
    window.sessionStorage.removeItem(GUEST_OTP_CHALLENGE_KEY);
  }
  return { success: true };
}

export async function adminGetCustomers() {
  await requireActiveAdminRole();
  const byPhone = new Map();

  // 1. Read Supabase customer_profiles if migration has been applied
  try {
    const { data, error } = await supabase
      .from('customer_profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      data.forEach((c) => {
        const key = normalizePhoneNumber(c.phone);
        if (key) byPhone.set(key, c);
      });
    }
  } catch {
    // Table may not be migrated yet in live Supabase
  }

  // 2. Read local dev OTP customers if running under Vite dev server
  if (import.meta.env.DEV) {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const resp = await fetch('/__admin-customers', {
        headers: { Authorization: `Bearer ${session?.access_token || ''}` },
      });
      const out = await resp.json().catch(() => ({}));
      if (resp.ok && Array.isArray(out?.customers)) {
        out.customers.forEach((c) => {
          const key = normalizePhoneNumber(c.phone);
          if (key && !byPhone.has(key)) byPhone.set(key, c);
        });
      }
    } catch {
      // Ignore if unavailable
    }
  }

  // 3. Derive unique guest accounts from live Supabase reservations so Admin Users always populates in production
  try {
    const { data: resRows } = await supabase
      .from('reservations')
      .select('full_name, phone, email, created_at')
      .order('created_at', { ascending: false });
    if (Array.isArray(resRows)) {
      resRows.forEach((r) => {
        const key = normalizePhoneNumber(r.phone);
        if (key && !byPhone.has(key)) {
          byPhone.set(key, {
            id: `res_guest_${key}`,
            full_name: r.full_name,
            phone: key,
            email: r.email || '',
            otp_verified: true,
            created_at: r.created_at,
          });
        }
      });
    }
  } catch {
    // Non-blocking
  }

  return { success: true, data: Array.from(byPhone.values()) };
}
