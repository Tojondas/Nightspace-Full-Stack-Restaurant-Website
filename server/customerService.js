import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'server', '.data');
const CUSTOMERS_FILE = path.join(DATA_DIR, 'customers.json');
const BOOKINGS_FILE = path.join(DATA_DIR, 'customer-bookings.json');
const OTP_TTL_MS = 5 * 60 * 1000;
const SESSION_SECRET = process.env.NIGHTSPACE_DEV_OTP_SECRET || crypto.randomBytes(32).toString('hex');

const otpStore = new Map();

export function normalizePhone(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

function readCustomers() {
  try {
    if (!fs.existsSync(CUSTOMERS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(CUSTOMERS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomers(list) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CUSTOMERS_FILE, JSON.stringify(list, null, 2), 'utf8');
}

export function createCustomerToken(customer) {
  const payload = Buffer.from(
    JSON.stringify({ id: customer.id, phone: customer.phone, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyCustomerToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded?.phone || decoded.exp < Date.now()) return null;
    return readCustomers().find((c) => c.phone === decoded.phone) || null;
  } catch {
    return null;
  }
}

export function maskEmail(email) {
  const clean = String(email || '').trim();
  const idx = clean.indexOf('@');
  if (idx <= 1) return clean;
  const local = clean.slice(0, idx);
  const domain = clean.slice(idx + 1);
  return `${local.slice(0, 2)}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export function issueDevOtp({ mode = 'signup', phone, fullName, email }) {
  const norm = normalizePhone(phone);
  if (norm.replace(/\D/g, '').length < 8) {
    throw new Error('Please enter a valid phone number with country code (e.g. +919876543210).');
  }

  const existing = readCustomers().find((c) => c.phone === norm) || null;
  let targetName = String(fullName || '').trim();
  let targetEmail = String(email || '').trim();

  if (mode === 'login') {
    if (!existing) {
      const err = new Error('No account found for this phone number. Please create an account first.');
      err.code = 'ACCOUNT_NOT_FOUND';
      throw err;
    }
    targetName = targetName || existing.full_name || 'NIGHTSPACE Guest';
    targetEmail = targetEmail || existing.email || '';
    if (!targetEmail || !targetEmail.includes('@')) {
      const err = new Error('This account has no email for OTP delivery. Please update your details in Create Account.');
      err.code = 'EMAIL_REQUIRED';
      throw err;
    }
  } else {
    if (!targetName || targetName.length < 2) {
      throw new Error('Please enter your full name.');
    }
    if (!targetEmail || !targetEmail.includes('@')) {
      throw new Error('Please enter a valid email address to receive your verification OTP.');
    }
  }

  const code = String(crypto.randomInt(100000, 999999));
  otpStore.set(norm, {
    codeHash: crypto.createHash('sha256').update(code).digest('hex'),
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    fullName: targetName,
    email: targetEmail,
  });

  return {
    success: true,
    phone: norm,
    email: targetEmail,
    maskedEmail: maskEmail(targetEmail),
    fullName: targetName,
    code,
    expiresInSeconds: 300,
  };
}

export function verifyDevOtp({ phone, otp, fullName, email }) {
  const norm = normalizePhone(phone);
  const entry = otpStore.get(norm);
  if (!entry) {
    throw new Error('OTP expired or not requested. Please request a new code.');
  }
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(norm);
    throw new Error('OTP expired. Please request a new verification code.');
  }
  entry.attempts += 1;
  if (entry.attempts > 5) {
    otpStore.delete(norm);
    throw new Error('Too many failed OTP attempts. Please request a new code.');
  }

  const candidateHash = crypto.createHash('sha256').update(String(otp || '').trim()).digest('hex');
  if (candidateHash !== entry.codeHash) {
    throw new Error('Invalid OTP code. Please check and try again.');
  }

  otpStore.delete(norm);

  const list = readCustomers();
  const existingIdx = list.findIndex((c) => c.phone === norm);
  const now = new Date().toISOString();
  const finalName = String(fullName || entry.fullName || '').trim();
  const finalEmail = String(email || entry.email || '').trim();

  let customer;
  if (existingIdx >= 0) {
    customer = {
      ...list[existingIdx],
      full_name: finalName || list[existingIdx].full_name,
      email: finalEmail || list[existingIdx].email || '',
      otp_verified: true,
      last_login_at: now,
      updated_at: now,
    };
    list[existingIdx] = customer;
  } else {
    customer = {
      id: `guest_${crypto.randomBytes(6).toString('hex')}`,
      full_name: finalName || 'NIGHTSPACE Guest',
      phone: norm,
      email: finalEmail,
      otp_verified: true,
      auth_provider: 'phone_otp',
      created_at: now,
      last_login_at: now,
      updated_at: now,
    };
    list.unshift(customer);
  }

  writeCustomers(list);
  const token = createCustomerToken(customer);
  return { success: true, customer, token };
}

export function listRegisteredCustomers() {
  return readCustomers();
}

function readBookings() {
  try {
    if (!fs.existsSync(BOOKINGS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(BOOKINGS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendCustomerBooking(phone, booking) {
  const norm = normalizePhone(phone);
  if (!norm) return null;
  const list = readBookings();
  const entry = {
    id: `bk_${crypto.randomBytes(5).toString('hex')}`,
    phone: norm,
    full_name: String(booking.full_name || '').trim(),
    email: String(booking.email || '').trim(),
    reservation_date: booking.reservation_date,
    reservation_time: booking.reservation_time,
    guests: Number(booking.guests) || 2,
    special_requests: booking.special_requests || null,
    status: booking.status || 'pending',
    created_at: new Date().toISOString(),
  };
  list.unshift(entry);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(list, null, 2), 'utf8');
  return entry;
}

export function getCustomerBookingsByPhone(phone) {
  const norm = normalizePhone(phone);
  return readBookings().filter((b) => b.phone === norm);
}
