import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { dispatchGuestEmail, dispatchOtpEmail } from './server/mailService.js';
import {
  appendCustomerBooking,
  getCustomerBookingsByPhone,
  issueDevOtp,
  listRegisteredCustomers,
  verifyCustomerToken,
  verifyDevOtp,
} from './server/customerService.js';
import {
  createOtpChallenge,
  verifyGuestSessionToken,
  verifyOtpChallenge,
} from './server/statelessOtp.js';

const ALLOWED_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function nightspaceAdminMediaPlugin(env) {
  const supabaseUrl = env.VITE_SUPABASE_URL;
  const supabaseKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY;

  async function verifyAdminJwt(authHeader) {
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

    return { ok: true, admin: record };
  }

  return {
    name: 'nightspace-admin-dev-upload',
    configureServer(server) {
      const handleAdminUploadReq = async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ success: false, message: 'Method not allowed.' }));
          return;
        }

        try {
          const auth = await verifyAdminJwt(req.headers.authorization);
          if (!auth.ok) {
            res.statusCode = auth.status;
            res.end(JSON.stringify({ success: false, message: auth.message }));
            return;
          }

          const chunks = [];
          let totalBytes = 0;
          const MAX_BYTES = 8 * 1024 * 1024;
          for await (const chunk of req) {
            totalBytes += chunk.length;
            if (totalBytes > MAX_BYTES) {
              res.statusCode = 413;
              res.end(JSON.stringify({ success: false, message: 'Uploaded image exceeds 4 MB limit.' }));
              return;
            }
            chunks.push(chunk);
          }

          const rawBuf = Buffer.concat(chunks);
          const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
          let mimeType = contentType;
          let origName = decodeURIComponent(String(req.headers['x-file-name'] || 'photo'));
          let fileBuffer = rawBuf;

          if (contentType === 'application/json') {
            const body = JSON.parse(rawBuf.toString('utf8') || '{}');
            mimeType = String(body.mimeType || '').toLowerCase();
            origName = String(body.fileName || 'photo');
            fileBuffer = Buffer.from(String(body.dataBase64 || ''), 'base64');
          }

          const ext = ALLOWED_MIME[mimeType];
          if (!ext || !fileBuffer?.length) {
            res.statusCode = 400;
            res.end(JSON.stringify({ success: false, message: 'Invalid image format (JPG, PNG, WebP, GIF only).' }));
            return;
          }

          const baseName = origName
            .replace(/\.[^.]+$/, '')
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/(^-|-$)/g, '')
            .slice(0, 40) || 'photo';

          const outName = `${Date.now()}-${baseName}.${ext}`;
          const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
          fs.mkdirSync(uploadsDir, { recursive: true });
          fs.writeFileSync(path.join(uploadsDir, outName), fileBuffer);

          res.statusCode = 200;
          res.end(JSON.stringify({ success: true, url: `/uploads/${outName}`, storage: 'local-dev' }));
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ success: false, message: err.message || 'Upload failed.' }));
        }
      };

      server.middlewares.use('/__admin-upload', handleAdminUploadReq);
      server.middlewares.use('/api/admin-upload', handleAdminUploadReq);

      const handleAdminEmailReq = async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ sent: false, message: 'Method not allowed.' }));
          return;
        }

        try {
          const auth = await verifyAdminJwt(req.headers.authorization);
          if (!auth.ok) {
            console.warn(`[NIGHTSPACE EMAIL] Rejected (${auth.status}): ${auth.message}`);
            res.statusCode = auth.status;
            res.end(JSON.stringify({ sent: false, message: auth.message }));
            return;
          }

          let raw = '';
          for await (const chunk of req) raw += chunk;
          const body = JSON.parse(raw || '{}');
          const freshEnv = { ...env, ...loadEnv('development', process.cwd(), '') };
          const activeUrl = freshEnv.VITE_SUPABASE_URL || supabaseUrl;
          const activeKey = freshEnv.VITE_SUPABASE_PUBLISHABLE_KEY || freshEnv.VITE_SUPABASE_ANON_KEY || supabaseKey;

          let enrichedPayload = { ...body };
          if (body.kind !== 'enquiry' && body.reservationId && activeUrl && activeKey && req.headers.authorization) {
            try {
              const dbResp = await fetch(
                `${activeUrl}/rest/v1/reservations?id=eq.${encodeURIComponent(body.reservationId)}&select=*`,
                {
                  headers: { apikey: activeKey, Authorization: req.headers.authorization },
                }
              );
              if (dbResp.ok) {
                const dbRows = await dbResp.json();
                const row = Array.isArray(dbRows) ? dbRows[0] : null;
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
              // Fall back gracefully
            }
          }

          const result = await dispatchGuestEmail(freshEnv, enrichedPayload);

          if (result.sent) {
            console.log(
              `[NIGHTSPACE EMAIL] Sent (${enrichedPayload.kind || 'reservation'}:${enrichedPayload.status || 'updated'}) via ${result.provider} to ${enrichedPayload.toEmail}`
            );
          } else {
            console.error(
              `[NIGHTSPACE EMAIL] Failed (${enrichedPayload.kind || 'reservation'}:${enrichedPayload.status || 'updated'}) to ${enrichedPayload.toEmail}: ${result.message}`
            );
          }

          res.statusCode = 200;
          res.end(JSON.stringify(result));
        } catch (err) {
          console.error('[NIGHTSPACE EMAIL] Server error:', err?.message || err);
          res.statusCode = 500;
          res.end(JSON.stringify({ sent: false, configured: true, message: err.message || 'Email failed.' }));
        }
      };

      server.middlewares.use('/__admin-send-email', handleAdminEmailReq);
      server.middlewares.use('/api/admin-send-email', handleAdminEmailReq);

      server.middlewares.use('/api/customer-otp/send', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ success: false, message: 'Method not allowed.' }));
          return;
        }
        try {
          let raw = '';
          for await (const chunk of req) raw += chunk;
          const body = JSON.parse(raw || '{}');
          const freshEnv = { ...env, ...loadEnv('development', process.cwd(), '') };
          const challenge = createOtpChallenge(body, freshEnv);
          const mailOut = await dispatchOtpEmail(freshEnv, {
            toEmail: challenge.email,
            guestName: challenge.fullName,
            phone: challenge.phone,
            code: challenge.code,
            mode: body.mode || 'signup',
          });
          if (!mailOut.sent) {
            res.statusCode = 500;
            res.end(JSON.stringify({ success: false, message: mailOut.message || 'Could not send OTP email.' }));
            return;
          }
          console.log(`[NIGHTSPACE OTP] Sent 6-digit OTP via ${mailOut.provider} to ${challenge.maskedEmail} (${challenge.phone})`);
          res.statusCode = 200;
          res.end(
            JSON.stringify({
              success: true,
              phone: challenge.phone,
              maskedEmail: challenge.maskedEmail,
              otpToken: challenge.otpToken,
              expiresInSeconds: challenge.expiresInSeconds,
              delivery: 'email',
              message: `Verification OTP sent to ${challenge.maskedEmail}. Please check your inbox.`,
            })
          );
        } catch (err) {
          res.statusCode = 400;
          res.end(JSON.stringify({ success: false, message: err.message || 'Could not send OTP.' }));
        }
      });

      server.middlewares.use('/api/customer-otp/verify', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ success: false, message: 'Method not allowed.' }));
          return;
        }
        try {
          let raw = '';
          for await (const chunk of req) raw += chunk;
          const body = JSON.parse(raw || '{}');
          const freshEnv = { ...env, ...loadEnv('development', process.cwd(), '') };
          const out = verifyOtpChallenge(body, freshEnv);
          res.statusCode = 200;
          res.end(JSON.stringify(out));
        } catch (err) {
          res.statusCode = 400;
          res.end(JSON.stringify({ success: false, message: err.message || 'OTP verification failed.' }));
        }
      });

      server.middlewares.use('/api/customer-session', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        const auth = req.headers.authorization || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
        const freshEnv = { ...env, ...loadEnv('development', process.cwd(), '') };
        const customer = verifyGuestSessionToken(token, freshEnv);
        if (!customer) {
          res.statusCode = 200;
          res.end(JSON.stringify({ authenticated: false, customer: null, bookings: [] }));
          return;
        }
        const bookings = getCustomerBookingsByPhone(customer.phone);
        res.statusCode = 200;
        res.end(JSON.stringify({ authenticated: true, customer, bookings }));
      });

      server.middlewares.use('/__customer-otp/send', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ success: false, message: 'Method not allowed.' }));
          return;
        }
        try {
          let raw = '';
          for await (const chunk of req) raw += chunk;
          const body = JSON.parse(raw || '{}');
          const otpData = issueDevOtp(body);
          const freshEnv = { ...env, ...loadEnv('development', process.cwd(), '') };
          const mailOut = await dispatchOtpEmail(freshEnv, {
            toEmail: otpData.email,
            guestName: otpData.fullName,
            phone: otpData.phone,
            code: otpData.code,
            mode: body.mode || 'signup',
          });

          if (!mailOut.sent) {
            console.error(`[NIGHTSPACE OTP] Failed sending OTP to ${otpData.email}: ${mailOut.message}`);
            res.statusCode = 500;
            res.end(JSON.stringify({ success: false, message: mailOut.message || 'Could not send OTP email.' }));
            return;
          }

          console.log(`[NIGHTSPACE OTP] Sent 6-digit OTP via ${mailOut.provider} to ${otpData.maskedEmail} (${otpData.phone})`);
          res.statusCode = 200;
          res.end(
            JSON.stringify({
              success: true,
              phone: otpData.phone,
              maskedEmail: otpData.maskedEmail,
              expiresInSeconds: otpData.expiresInSeconds,
              delivery: 'email',
              message: `Verification OTP sent to ${otpData.maskedEmail}. Please check your inbox.`,
            })
          );
        } catch (err) {
          res.statusCode = err?.code === 'ACCOUNT_NOT_FOUND' ? 404 : 400;
          res.end(
            JSON.stringify({
              success: false,
              code: err?.code || 'OTP_ERROR',
              message: err.message || 'Could not send OTP.',
            })
          );
        }
      });

      server.middlewares.use('/__customer-otp/verify', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ success: false, message: 'Method not allowed.' }));
          return;
        }
        try {
          let raw = '';
          for await (const chunk of req) raw += chunk;
          const body = JSON.parse(raw || '{}');
          const out = verifyDevOtp(body);
          res.statusCode = 200;
          res.end(JSON.stringify(out));
        } catch (err) {
          res.statusCode = 400;
          res.end(JSON.stringify({ success: false, message: err.message || 'OTP verification failed.' }));
        }
      });

      server.middlewares.use('/__customer-session', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        const auth = req.headers.authorization || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
        const customer = verifyCustomerToken(token);
        if (!customer) {
          res.statusCode = 200;
          res.end(JSON.stringify({ authenticated: false, customer: null, bookings: [] }));
          return;
        }
        const bookings = getCustomerBookingsByPhone(customer.phone);
        res.statusCode = 200;
        res.end(JSON.stringify({ authenticated: true, customer, bookings }));
      });

      server.middlewares.use('/__customer-bookings', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ success: false, message: 'Method not allowed.' }));
          return;
        }
        const auth = req.headers.authorization || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
        const customer = verifyCustomerToken(token);
        if (!customer) {
          res.statusCode = 401;
          res.end(JSON.stringify({ success: false, message: 'Guest session required.' }));
          return;
        }
        let raw = '';
        for await (const chunk of req) raw += chunk;
        const body = JSON.parse(raw || '{}');
        const entry = appendCustomerBooking(customer.phone, body);
        res.statusCode = 200;
        res.end(JSON.stringify({ success: true, booking: entry }));
      });

      server.middlewares.use('/__admin-customers', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        const auth = await verifyAdminJwt(req.headers.authorization);
        if (!auth.ok) {
          res.statusCode = auth.status;
          res.end(JSON.stringify({ success: false, message: auth.message }));
          return;
        }
        res.statusCode = 200;
        res.end(JSON.stringify({ success: true, customers: listRegisteredCustomers() }));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), nightspaceAdminMediaPlugin(env)],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:8000',
          changeOrigin: true,
          rewrite: (pathStr) => pathStr.replace(/^\/api/, '/api'),
        },
      },
    },
    build: {
      outDir: mode === 'public' ? 'dist-public' : mode === 'admin' ? 'dist-admin' : 'dist',
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three', '@react-three/fiber', '@react-three/drei'],
            motion: ['gsap', 'framer-motion', 'lenis'],
          },
        },
      },
    },
  };
});
