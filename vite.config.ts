import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base '/' fits https://pulsemaze.github.io (user/organisation pages site). No source maps in production builds.
export default defineConfig({
  base: '/',
  plugins: [react()],
  build: { sourcemap: false, target: 'es2022' },
});
