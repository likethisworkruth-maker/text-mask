import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  // Development (serve): use '/' as base for smooth HMR and routing. Production (build): use relative './' so it works anywhere
  const isBuild = command === 'build';
  const base = isBuild ? './' : '/';
  console.log(`Vite compilation - Mode: "${mode}", command: "${command}", Base path: "${base}"`);
  return {
    plugins: [
      react(),
      {
        name: 'serve-gzip-files',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (req.url && req.url.endsWith('.gz')) {
              // Serve .gz files as binary gzip files, not as compressed responses
              res.setHeader('Content-Type', 'application/gzip');
              // Don't set Content-Encoding - let the client handle decompression
            }
            next();
          });
        }
      }
    ],
    base: base
  };
})
