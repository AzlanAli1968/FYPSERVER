import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  build: {
    target: 'esnext',
    outDir: 'build',
  },

  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: true,

    proxy: {
      // Frontend: /api/settings
      // Backend:  http://127.0.0.1:8000/settings
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        ws: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },

      // Keep this only for old frontend code using /video/main directly
      // New code can also use /api/video/main
      '/video': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },

      // Keep this for old websocket code using /ws/detections/main directly
      // Better new code should use /api/ws/detections/main
      '/ws': {
        target: 'ws://127.0.0.1:8000',
        changeOrigin: true,
        ws: true,
      },
    },
  },
});