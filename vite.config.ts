import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base '/five-roles/' matches the GitHub Pages project path
// (https://cm-jccho.github.io/five-roles/).
export default defineConfig({
  base: '/five-roles/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    cssMinify: false,
  },
})
