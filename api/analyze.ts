// Vercel serverless function. Sends the product's real photos to a vision
// model (via fal's OpenRouter vision router → Gemini 2.5 Flash) and returns a
// structured critique + the missing shots to capture/generate. Uses the same
// FAL_KEY as image generation — no second provider key needed.

export const config = { maxDuration: 60 };

const VISION_MODEL = 'google/gemini-2.5-flash';

const RUBRIC = `You are a senior e-commerce product-photography reviewer and prompt engineer for a Shopify beauty/cosmetics store.
Evaluate the provided product photo(s) against these criteria:
- Lighting: even and soft, no harsh shadows or blown highlights
- Background: clean/seamless for hero shots, intentional for lifestyle
- Focus & resolution: sharp and high-resolution
- Composition & framing: product well-placed, not awkwardly cropped
- Angle coverage: front hero, label/back, texture/detail, lifestyle/in-use
- Label/text legibility
Identify concrete problems with the CURRENT photos and the MISSING shot types this listing still needs.`;

function buildInstruction(productName: string, photoTarget: number, photoCount: number): string {
  return `${RUBRIC}

Product: "${productName}"
Photo target for this listing: ${photoTarget}
Photos provided for review: ${photoCount}

Recommend 4-6 shots this listing still needs. Cover a useful spread such as: a clean front-facing hero, a label/packaging close-up, a texture/ingredient macro, a lifestyle/in-use scene, and at least one cinematic, editorial beauty shot with dramatic lighting.

For EACH recommended shot, write a production-grade text-to-image "prompt" that a designer could run as-is to generate that exact shot of THIS product. Every prompt MUST:
- Name the product ("${productName}") and keep its real form/packaging recognizable.
- Specify camera & lens (e.g. "85mm macro", "50mm"), and framing.
- Specify a concrete lighting setup (e.g. "soft key light camera-left, gentle rim light, large softbox", "cinematic low-key with warm rim").
- Specify the background/surface, any props, color palette, and mood.
- End with quality tags: "photorealistic, high resolution, e-commerce product photography".
Make the prompts vivid and specific — not generic.

Respond with STRICT JSON only — no markdown fences, no prose outside the JSON — matching exactly:
{
  "verdict": string,          // 1-2 sentences on the listing's photo health, specific to what you see
  "score": number,            // 0-100 overall quality + coverage score
  "issues": string[],         // concrete problems with the CURRENT photos, max 5, plain sentences (no markdown)
  "recommendedShots": [
    {
      "title": string,        // short shot name, e.g. "Clean hero", "Texture macro", "Cinematic lighting"
      "reason": string,       // why this shot matters for THIS product, one sentence
      "prompt": string        // the detailed generation prompt described above
    }
  ]
}`;
}

function extractJson(text: string): any | null {
  if (!text) return null;
  let t = text.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(t.slice(start, end + 1));
  } catch {
    return null;
  }
}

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
    const productName = String(body.productName ?? 'Product');
    const photoTarget = Number(body.photoTarget ?? 5);
    const imageUrls: string[] = Array.isArray(body.imageUrls)
      ? body.imageUrls.filter((u: unknown) => typeof u === 'string' && /^https?:\/\//.test(u)).slice(0, 4)
      : [];

    if (imageUrls.length === 0) {
      res.status(400).json({ error: 'No analyzable (public http) image URLs were provided.' });
      return;
    }

    const prompt = buildInstruction(productName, photoTarget, imageUrls.length);

    const falRes = await fetch('https://fal.run/openrouter/router/vision', {
      method: 'POST',
      headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: VISION_MODEL, image_urls: imageUrls, prompt }),
    });

    if (!falRes.ok) {
      const detail = await falRes.text();
      res.status(502).json({ error: 'Vision provider returned an error.', detail });
      return;
    }

    const data = await falRes.json();
    const raw = typeof data?.output === 'string' ? data.output : '';
    const parsed = extractJson(raw);
    if (!parsed) {
      res.status(502).json({ error: 'Could not parse analysis JSON.', detail: raw.slice(0, 500) });
      return;
    }

    res.status(200).json({
      verdict: typeof parsed.verdict === 'string' ? parsed.verdict : 'Analysis complete.',
      score: Number.isFinite(parsed.score) ? parsed.score : null,
      issues: Array.isArray(parsed.issues) ? parsed.issues.map(String).slice(0, 5) : [],
      recommendedShots: Array.isArray(parsed.recommendedShots)
        ? parsed.recommendedShots
            .filter((s: any) => s && typeof s.title === 'string')
            .map((s: any) => ({
              title: String(s.title),
              reason: typeof s.reason === 'string' ? s.reason : '',
              prompt: typeof s.prompt === 'string' ? s.prompt : '',
            }))
            .slice(0, 5)
        : [],
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Analysis failed.', detail: String(err?.message ?? err) });
  }
}
