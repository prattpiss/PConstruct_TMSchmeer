import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    // For GitHub Pages: set VITE_BASE_PATH env or use default '/'
    // Project Page (e.g. /PConstruct_TMSchmeer/): base: '/PConstruct_TMSchmeer/'
    // User Page (prattpiss.github.io): base: '/'
    base: env.VITE_BASE_PATH || '/',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@domain': path.resolve(__dirname, 'src/domain'),
        '@stores': path.resolve(__dirname, 'src/stores'),
        '@components': path.resolve(__dirname, 'src/components'),
        '@features': path.resolve(__dirname, 'src/features'),
        '@shell': path.resolve(__dirname, 'src/shell'),
      },
    },
  }
})
