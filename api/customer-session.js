import { verifyGuestSessionToken } from '../server/statelessOtp.js';

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const customer = verifyGuestSessionToken(token, process.env);

  if (!customer) {
    res.statusCode = 200;
    res.end(JSON.stringify({ authenticated: false, customer: null }));
    return;
  }

  res.statusCode = 200;
  res.end(JSON.stringify({ authenticated: true, customer }));
}
