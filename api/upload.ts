// Vercel serverless function. Persists a merchant-uploaded (or generated) image
// to Vercel Blob and returns a stable public URL — needed so uploaded photos
// can be sent to the vision/generation models and don't disappear.
//
// Requires a Blob store (Vercel dashboard → Storage → Create → Blob), which
// provides BLOB_READ_WRITE_TOKEN. Without it, returns 501 and the client keeps
// using the in-memory data URL.

import { put } from '@vercel/blob';

export const config = { maxDuration: 30 };

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    res.status(501).json({ error: 'Blob storage is not configured (no BLOB_READ_WRITE_TOKEN).' });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {};
    const dataUrl: unknown = body.dataUrl;
    const filename: string = typeof body.filename === 'string' ? body.filename : 'image';

    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
      res.status(400).json({ error: 'A base64 "dataUrl" is required.' });
      return;
    }

    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      res.status(400).json({ error: 'Invalid data URL.' });
      return;
    }

    const contentType = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    const ext = (contentType.split('/')[1] ?? 'png').replace(/[^a-z0-9]/gi, '');
    const safeName = filename.replace(/[^a-z0-9.\-_]/gi, '_').slice(0, 60);
    const key = `uploads/${Date.now()}-${safeName}.${ext}`;

    const blob = await put(key, buffer, { access: 'public', contentType });
    res.status(200).json({ url: blob.url });
  } catch (err: any) {
    res.status(500).json({ error: 'Upload failed.', detail: String(err?.message ?? err) });
  }
}
