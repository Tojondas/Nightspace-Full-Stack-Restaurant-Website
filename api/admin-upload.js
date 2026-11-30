import { put } from '@vercel/blob';
import { verifyAdminJwt } from '../server/adminAuth.js';

const ALLOWED_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_BYTES = 4.2 * 1024 * 1024;

export const config = {
  api: {
    bodyParser: false,
  },
};

async function readRawBuffer(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BYTES) {
      throw new Error('Image must be 4 MB or smaller for cloud upload.');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ success: false, message: 'Method not allowed.' }));
    return;
  }

  try {
    const auth = await verifyAdminJwt(req.headers.authorization, process.env);
    if (!auth.ok) {
      res.statusCode = auth.status;
      res.end(JSON.stringify({ success: false, message: auth.message }));
      return;
    }

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      res.statusCode = 500;
      res.end(
        JSON.stringify({
          success: false,
          message: 'Cloud upload storage token is not configured in Vercel.',
        })
      );
      return;
    }

    const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    let mimeType = contentType;
    let fileName = decodeURIComponent(String(req.headers['x-file-name'] || 'photo'));
    let buffer;

    if (contentType === 'application/json') {
      const rawBuf = await readRawBuffer(req);
      const parsed = JSON.parse(rawBuf.toString('utf8') || '{}');
      mimeType = String(parsed.mimeType || '').toLowerCase();
      fileName = String(parsed.fileName || 'photo');
      buffer = Buffer.from(String(parsed.dataBase64 || ''), 'base64');
    } else {
      buffer = await readRawBuffer(req);
    }

    const ext = ALLOWED_MIME[mimeType];
    if (!ext) {
      res.statusCode = 400;
      res.end(JSON.stringify({ success: false, message: 'Only JPG, PNG, WebP, and GIF images are supported.' }));
      return;
    }

    if (!buffer || buffer.length === 0) {
      res.statusCode = 400;
      res.end(JSON.stringify({ success: false, message: 'Uploaded image file is empty.' }));
      return;
    }

    const baseName =
      fileName
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 24) || 'photo';

    const outName = `uploads/${Date.now()}-${baseName}.${ext}`;
    const blob = await put(outName, buffer, {
      access: 'public',
      contentType: mimeType,
      addRandomSuffix: true,
    });

    res.statusCode = 200;
    res.end(JSON.stringify({ success: true, url: blob.url, storage: 'vercel-blob' }));
  } catch (err) {
    res.statusCode = 500;
    res.end(JSON.stringify({ success: false, message: err.message || 'Image upload failed.' }));
  }
}
