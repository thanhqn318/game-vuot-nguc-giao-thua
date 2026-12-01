import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5174,
    open: false,
  },
  build: {
    rollupOptions: {
      output: {
        // Phaser (~1,4 MB) tách chunk riêng: đổi code game không làm trình duyệt tải lại Phaser.
        manualChunks: (id) => (id.includes('node_modules/phaser') ? 'phaser' : undefined),
      },
    },
    chunkSizeWarningLimit: 1600,
  },
});
