import { defineConfig } from 'vite';
// Cloudflare Pages serves from the domain root, so base is '/'.
export default defineConfig({ base: '/', build: { chunkSizeWarningLimit: 900 } });
