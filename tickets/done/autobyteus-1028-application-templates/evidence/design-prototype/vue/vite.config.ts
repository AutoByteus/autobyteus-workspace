import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  build: { chunkSizeWarningLimit: 4000 }, // in kB; AutoByteus serves the page from the user's own node
});
