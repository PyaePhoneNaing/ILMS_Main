import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, existsSync } from 'fs';

// Plugin to copy JSON files to dist
const copyJsonFiles = () => {
  return {
    name: 'copy-json-files',
    writeBundle() {
      const files = ['all_vehicles.json', 'lanes.json'];
      files.forEach(file => {
        if (existsSync(file)) {
          copyFileSync(file, `dist/${file}`);
          console.log(`Copied ${file} to dist/`);
        }
      });
    },
  };
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), copyJsonFiles()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
    },
  },
  server: {
    port: 5173,
    fs: {
      allow: ['..']
    }
  },
});
