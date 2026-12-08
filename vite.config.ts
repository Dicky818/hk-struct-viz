import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/hk-struct-viz/',
  plugins: [react(), tailwindcss()],
  define: {
    __GIT_SHA__: JSON.stringify((process.env.VITE_GIT_SHA || 'local').slice(0, 7)),
  },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/three/')) return 'vendor-three';
          if (id.includes('/@react-three/')) return 'vendor-r3f';
          if (id.includes('/katex/')) return 'vendor-katex';
          if (id.includes('/lucide-react/')) return 'vendor-icons';
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/scheduler/') ||
            id.includes('/zustand/')
          ) {
            return 'vendor-react';
          }
          return 'vendor-misc';
        },
      },
    },
  },
});
