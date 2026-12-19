import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readdirSync } from 'node:fs'

// Cloudflare Pages와 같은 문서 주소를 로컬에서도 열 수 있게 한다.
function cleanGuideUrls(server) {
  const pages = new Set(readdirSync(server.config.publicDir)
    .filter(file => file.endsWith('.html') && file !== '404.html')
    .map(file => '/' + file.slice(0, -5)))
  server.middlewares.use((req, _res, next) => {
    const path = req.url?.split('?')[0]
    if (pages.has(path)) req.url = path + '.html' + req.url.slice(path.length)
    next()
  })
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'guide-urls',
      configureServer: cleanGuideUrls,
      configurePreviewServer: cleanGuideUrls,
    },
  ],
  server: {
    port: Number(process.env.PORT) || 5173,
    proxy: {
      // 로컬 API 서버 (npm run server) — Riot 키 은닉 + CORS 회피
      '/api': 'http://localhost:5175',
    },
  },
})
