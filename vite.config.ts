import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const basePath =
  process.env.VITE_BASE_PATH ||
  (process.env.GITHUB_ACTIONS ? '/On-tap-de-cuong/' : '/');

export default defineConfig({
  base: basePath,
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
