import crypto from 'node:crypto';

const OTP_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret(env = process.env) {
  const configured =
    env.NIGHTSPACE_OTP_SECRET ||
    env.NIGHTSPACE_DEV_OTP_SECRET ||
    env.MAIL_APP_PASSWORD ||
    'nightspace_local_fallback_secret_change_in_prod';
  return crypto.createHash('sha256').update(String(configured)).digest('hex');
}

export function normalizePhone(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

export function maskEmail(email) {
  const clean = String(email || '').trim();
  const idx = clean.indexOf('@');
  if (idx <= 1) return clean;
  const local = clean.slice(0, idx);
  const domain = clean.slice(idx + 1);
  return `${local.slice(0, 2)}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
}

function signPayload(payloadObj, secret) {
  const encoded = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function hashOtpCode(salt, code) {
  return crypto.createHash('sha256').update(`${salt}:${String(code).trim()}`).digest('hex');
}

export function createOtpChallenge({ mode = 'signup', phone, fullName, email }, env = process.env) {
  const norm = normalizePhone(phone);
  if (norm.replace(/\D/g, '').length < 8) {
    throw new Error('Please enter a valid phone number with country code (e.g. +919876543210).');
  }

  const targetEmail = String(email || '').trim();
  if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
    throw new Error('Please enter a valid email address to receive your 6-digit OTP.');
  }

  const targetName = String(fullName || '').trim() || 'NIGHTSPACE Guest';
  if (mode === 'signup' && targetName.length < 2) {
    throw new Error('Please enter your full name.');
  }

  const code = String(crypto.randomInt(100000, 999999));
  const salt = crypto.randomBytes(8).toString('hex');
  const secret = getSecret(env);

  const otpToken = signPayload(
    {
      typ: 'otp',
      mode: mode === 'login' ? 'login' : 'signup',
      phone: norm,
      fullName: targetName,
      email: targetEmail,
      salt,
      codeHash: hashOtpCode(salt, code),
      exp: Date.now() + OTP_TTL_MS,
    },
    secret
  );

  return {
    code,
    phone: norm,
    email: targetEmail,
    maskedEmail: maskEmail(targetEmail),
    fullName: targetName,
    otpToken,
    expiresInSeconds: 300,
  };
}

export function verifyOtpChallenge({ otpToken, otp, phone, fullName, email }, env = process.env) {
  const secret = getSecret(env);
  const decoded = verifySignedToken(otpToken, secret);
  if (!decoded || decoded.typ !== 'otp') {
    throw new Error('OTP session expired or invalid. Please request a new code.');
  }
  if (Date.now() > decoded.exp) {
    throw new Error('OTP expired. Please request a new verification code.');
  }

  const norm = normalizePhone(phone || decoded.phone);
  if (norm !== decoded.phone) {
    throw new Error('Phone number does not match the OTP request.');
  }

  const candidateHash = hashOtpCode(decoded.salt, String(otp || '').trim());
  if (candidateHash !== decoded.codeHash) {
    throw new Error('Invalid 6-digit OTP code. Please check your email and try again.');
  }

  const now = new Date().toISOString();
  const customer = {
    id: `guest_${crypto.createHash('sha1').update(decoded.phone).digest('hex').slice(0, 12)}`,
    full_name: String(fullName || decoded.fullName || 'NIGHTSPACE Guest').trim(),
    phone: decoded.phone,
    email: String(email || decoded.email || '').trim(),
    otp_verified: true,
    auth_provider: 'phone_email_otp',
    created_at: now,
    last_login_at: now,
  };

  const token = signPayload(
    {
      typ: 'session',
      customer,
      exp: Date.now() + SESSION_TTL_MS,
    },
    secret
  );

  return { success: true, customer, token };
}

export function verifyGuestSessionToken(token, env = process.env) {
  const decoded = verifySignedToken(token, getSecret(env));
  if (!decoded || decoded.typ !== 'session' || !decoded.customer?.phone) {
    return null;
  }
  if (Date.now() > decoded.exp) return null;
  return decoded.customer;
}
