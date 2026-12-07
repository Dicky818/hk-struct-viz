import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/hk-struct-viz/',
  plugins: [react(), tailwindcss()],
  define: {
    __GIT_SHA__: JSON.stringify((process.env.VITE_GIT_SHA || 'local').slice(0, 7)),
  },
});
