import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'

// `npm run dev` talks to the real API through this proxy, so there is no CORS problem and the key stays server-side.
// DEV_API_URL is written to web/.env.local by scripts/deploy.sh; the key comes from the repo's git-ignored .env.local.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  let key = ''
  try { key = readFileSync('../.env.local', 'utf8').match(/API_KEY_VALUE=(\S+)/)?.[1] ?? '' } catch {}
  const target = env.DEV_API_URL ? new URL(env.DEV_API_URL) : null
  return {
    base: './', // the build also works under the /v2/ preview path
    plugins: [vue(), tailwindcss()],
    server: target ? {
      proxy: {
        '/api': { target: target.origin, changeOrigin: true, rewrite: () => target.pathname, headers: { 'x-api-key': key } },
        // M4: signed-in route; the Authorization header from the page passes through
        '/org-api': { target: target.origin, changeOrigin: true, rewrite: () => target.pathname.replace(/invoke$/, 'org') },
      },
    } : undefined,
  }
})
