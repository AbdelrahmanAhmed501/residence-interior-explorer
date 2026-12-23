import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
export default defineConfig(({command})=>({
  base: command==='build'?'/residence-interior-explorer/':'/',
  plugins:[react(),tailwindcss()],
  resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},
  build:{outDir:'docs'}
}));
