import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // We keep only the primary alias for your src folder
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'esnext',
    outDir: 'build',
  },
  server: {
    port: 3000,
    allowedHosts: true, 
    proxy: {
      // 1. Proxy API calls to your Python backend
      // Rewrites /api/status -> localhost:8000/status
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''), 
      },
      // 2. Proxy Video stream requests
      // Passes /video/main -> localhost:8000/video/main
      '/video': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      }
    }
  },
});