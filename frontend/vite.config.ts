import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// In development, requests to /api are forwarded to the backend, so the browser
// sees one origin and no CORS configuration is needed.
const backendUrl = process.env.VITE_DEV_API_PROXY ?? 'http://localhost:4000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: backendUrl, changeOrigin: true }
    }
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}']
  }
});
