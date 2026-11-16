import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const resolvePath = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@core': resolvePath('./src/core'),
      '@data': resolvePath('./src/data'),
      '@visual': resolvePath('./src/visual'),
      '@components': resolvePath('./src/components'),
      '@app': resolvePath('./src/app'),
      '@styles': resolvePath('./src/styles'),
      '@tests': resolvePath('./src/tests'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    watch: { ignored: ['**/backups/**', '**/restores/**', '**/.sites-runtime/**', '**/outputs/**'] },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
});
