import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import type { Connect } from 'vite'
import { createApi } from './server/api.ts'

export default defineConfig(({ mode }) => {
  const api = createApi(loadEnv(mode, process.cwd(), ''))
  const install = ({ middlewares }: { middlewares: Connect.Server }) => {
    middlewares.use((req, res, next) => {
      if (req.url?.startsWith('/api/')) return api(req, res)
      next()
    })
  }
  return {
    devtools: { apply: 'serve' },
    plugins: [react(), tailwindcss(), {
      name: 'movie-api',
      configureServer: install,
      configurePreviewServer: install,
    }],
  }
})
