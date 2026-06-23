// Lightweight status endpoint so the frontend can show whether real AI image
// generation is configured (FAL_KEY present) or running in placeholder mode.
// Never returns the key itself — only a boolean.
export default function handler(_req: any, res: any) {
  res.status(200).json({ aiEnabled: Boolean(process.env.FAL_KEY) });
}
