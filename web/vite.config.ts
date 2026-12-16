import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'

// Images may load only from the app itself, data:/blob: previews and the photo bucket (VITE_PHOTO_HOST, set by
// scripts/deploy.sh). AI text that slips an <img> past the chat sanitiser (lib/markdown.ts) then still cannot send data
// to another server. Build only: `npm run dev` stays unrestricted. A meta tag, not a CloudFront header, because the
// photo bucket already refers to the distribution (CORS) and CloudFormation forbids the loop.
function imageCsp(photoHost = ''): Plugin {
  if (photoHost && !/^https:\/\/[a-z0-9.-]+\.amazonaws\.com$/.test(photoHost)) throw new Error(`VITE_PHOTO_HOST is not an S3 host: ${photoHost}`)
  const policy = ["img-src 'self' data: blob:", photoHost].filter(Boolean).join(' ')
  return {
    name: 'image-csp', apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }],
  }
}

// `npm run dev` talks to the real API through this proxy, so there is no CORS problem and the key stays server-side.
// DEV_API_URL is written to web/.env.local by scripts/deploy.sh; the key comes from the repo's git-ignored .env.local.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  let key = ''
  try { key = readFileSync('../.env.local', 'utf8').match(/API_KEY_VALUE=(\S+)/)?.[1] ?? '' } catch {}
  const target = env.DEV_API_URL ? new URL(env.DEV_API_URL) : null
  return {
    base: './', // the build also works under the /v2/ preview path
    plugins: [vue(), tailwindcss(), imageCsp(env.VITE_PHOTO_HOST), VitePWA({
      // M10: installable, and opens with no signal (the app files and demo photos are kept on the device)
      registerType: 'autoUpdate',
      manifest: {
        name: 'Cleanup Crew Matcher', short_name: 'Crew Matcher', description: 'Plan post-flood clean-up crews with AI, checked against your safety rules.',
        start_url: './index.html', scope: './', display: 'standalone', theme_color: '#FE4F02', background_color: '#ECEEF1', lang: 'en',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,svg,csv,txt,json}'],
        globIgnores: ['**/heic-to-*.js'], // 3 MB and rarely needed: fetched only when a HEIC photo is added
        navigateFallback: 'index.html',
        runtimeCaching: [{ urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//, handler: 'StaleWhileRevalidate', options: { cacheName: 'fonts' } }],
      },
    })],
    server: target ? {
      proxy: {
        '/api': { target: target.origin, changeOrigin: true, rewrite: () => target.pathname, headers: { 'x-api-key': key } },
        // M4: signed-in route; the Authorization header from the page passes through
        '/org-api': { target: target.origin, changeOrigin: true, rewrite: () => target.pathname.replace(/invoke$/, 'org') },
      },
    } : undefined,
  }
})
