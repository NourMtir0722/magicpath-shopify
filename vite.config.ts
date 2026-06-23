import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

// Dev-only plugin: runs the Vercel-style `/api/*` handlers in-process so plain
// `npm run dev` exercises the real AI endpoints (analyze / generate / upload)
// without needing `vercel dev`. In production Vercel runs the same files.
function devApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      // Expose non-VITE_ secrets (FAL_KEY, BLOB_READ_WRITE_TOKEN) to handlers.
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) process.env[key] = value;
      }
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '';
        if (!url.startsWith('/api/')) return next();
        const name = url.split('?')[0].replace(/^\/api\//, '').replace(/\/+$/, '');
        try {
          let body = '';
          await new Promise<void>((resolve) => {
            req.on('data', (chunk) => (body += chunk));
            req.on('end', () => resolve());
          });
          const mod = await server.ssrLoadModule(`/api/${name}.ts`);
          const handler = mod.default as (req: unknown, res: unknown) => unknown;
          const reqShim = { method: req.method, headers: req.headers, body };
          const resShim = {
            statusCode: 200,
            status(code: number) {
              res.statusCode = code;
              this.statusCode = code;
              return this;
            },
            json(obj: unknown) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(obj));
            },
            send(data: unknown) {
              res.end(typeof data === 'string' ? data : JSON.stringify(data));
            },
          };
          await handler(reqShim, resShim);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'dev api error', detail: String((err as Error)?.message ?? err) }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), devApiPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  };
});
