import { dispatchOtpEmail } from '../../server/mailService.js';
import { createOtpChallenge } from '../../server/statelessOtp.js';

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
    res.end(JSON.stringify({ success: false, message: 'Method not allowed.' }));
    return;
  }

  try {
    const body = await readJsonBody(req);
    const challenge = createOtpChallenge(body, process.env);

    const mailOut = await dispatchOtpEmail(process.env, {
      toEmail: challenge.email,
      guestName: challenge.fullName,
      phone: challenge.phone,
      code: challenge.code,
      mode: body.mode || 'signup',
    });

    if (!mailOut.sent) {
      res.statusCode = 500;
      res.end(
        JSON.stringify({
          success: false,
          message: mailOut.message || 'Unable to deliver verification OTP email.',
        })
      );
      return;
    }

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
}
