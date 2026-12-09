import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { handleRequest } from './server.mjs';

if (!process.env.LLM_BASE_URL && !process.env.GEMINI_API_KEY)
  console.warn('GEMINI_API_KEY is not set, so Mom will use her scripted lines.');

export default defineConfig({
  appType: 'mpa',
  publicDir: false,
  server: {
    host: '127.0.0.1',
    port: Number(process.env.PORT || 3000),
    strictPort: true,
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/.dialogue/**',
        '**/mom.{transcript.jsonl,memory.json,memory.tmp,insights.json,insights.tmp}',
        // Mom's prompt and memory, in the top-level npcs/ only (js/npcs/ is the game's scripts)
        fileURLToPath(new URL('./npcs/**', import.meta.url)),
        '**/server.mjs',
      ],
    },
    watch: {
      ignored: ['**/.dialogue/**', '**/mom.{transcript.jsonl,memory.json,memory.tmp,insights.json,insights.tmp}'],
    },
  },
  plugins: [
    {
      name: 'numina-dev',
      configureServer(server) {
        server.middlewares.use('/api', (req, res) => {
          req.url = req.originalUrl;
          return handleRequest(req, res);
        });
      },
      hotUpdate({ file, server, type }) {
        // The classic scripts share globals and must all restart together.
        if (type === 'update' && file.startsWith(server.config.root + '/js/') && file.endsWith('.js')) {
          server.ws.send({ type: 'full-reload' });
          return [];
        }
      },
    },
  ],
});
