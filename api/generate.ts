// Vercel serverless function. Proxies image generation to fal.ai so the
// FAL_KEY never reaches the browser. Default model: Google "Nano Banana"
// (Gemini Flash Image) — strong product/identity preservation and cheap
// reference-image inputs, which fits product photography.
//
// Required env var (set in Vercel project settings, and .env.local for
// `vercel dev`):  FAL_KEY=<your fal.ai key>

export const config = { maxDuration: 60 };

const TEXT_TO_IMAGE = 'fal-ai/nano-banana';
const IMAGE_EDIT = 'fal-ai/nano-banana/edit';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const key = process.env.FAL_KEY;
  if (!key) {
    res.status(500).json({ error: 'FAL_KEY is not configured on the server.' });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {};
    const prompt: unknown = body.prompt;
    const imageUrl: unknown = body.imageUrl;

    if (typeof prompt !== 'string' || prompt.trim().length === 0) {
      res.status(400).json({ error: 'A non-empty "prompt" string is required.' });
      return;
    }

    // Only http(s) references work as fal inputs (data URLs from local uploads
    // do not). With a real product photo we edit it to keep the product
    // recognizable; otherwise we generate from text.
    const hasRef = typeof imageUrl === 'string' && /^https?:\/\//.test(imageUrl);
    const model = hasRef ? IMAGE_EDIT : TEXT_TO_IMAGE;
    const input = hasRef
      ? { prompt, image_urls: [imageUrl], num_images: 1 }
      : { prompt, num_images: 1 };

    const falRes = await fetch(`https://fal.run/${model}`, {
      method: 'POST',
      headers: {
        Authorization: `Key ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    });

    if (!falRes.ok) {
      const detail = await falRes.text();
      res.status(502).json({ error: 'Image provider returned an error.', detail });
      return;
    }

    const data = await falRes.json();
    const url = data?.images?.[0]?.url ?? data?.image?.url ?? null;
    if (!url) {
      res.status(502).json({ error: 'No image was returned by the provider.', detail: data });
      return;
    }

    res.status(200).json({ url });
  } catch (err: any) {
    res.status(500).json({ error: 'Generation failed.', detail: String(err?.message ?? err) });
  }
}
