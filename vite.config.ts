import { defineConfig, loadEnv, type HtmlTagDescriptor, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import fs from 'node:fs'

import siteConfiguration from './.figma/make/site.json'


// Vite config — https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // .figma/make/deploy-preview passes `--mode development` for cached-preview builds.
  const emitSourcemaps = mode === 'development'

  return {
    base: process.env.FIGMA_PUBLIC_URL ? `${process.env.FIGMA_PUBLIC_URL}/` : '/',
    // Keep a single React dependency graph and prevent older optimized chunks
    // from surviving dependency changes.
    cacheDir: 'node_modules/.vite-hydh2o-v3',
    build: {
      sourcemap: emitSourcemaps ? 'inline' : false,
      minify: !emitSourcemaps,
    },
    plugins: [
      react(),
      tailwindcss(),
      hydh2oStorePlugin(env),
      figmaSiteConfiguration(siteConfiguration),
      figmaErrorOverlayReplay(),
      figmaReactRefreshBoundaryFallback(),
      figmaMakeKitPlugin({ storiesGlob: '/src/**/*.stories.{ts,tsx,js,jsx}' }),
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
      ],
    },
    server: {
      host: process.env.FIGMA_DEV_SERVER_HOST || '0.0.0.0',
      port: parseInt(process.env.PORT || '8443'),
      strictPort: true,
      watch: {
        ignored: [
          '**/.figma/**',
          '**/src/store/*.csv',
          '**/src/store/**/*.csv',
          /src[\\/]store[\\/].*\.csv$/,
        ],
      },
    },
    preview: {
      host: process.env.FIGMA_DEV_SERVER_HOST || '0.0.0.0',
      port: parseInt(process.env.PORT || '8443'),
    },
  }
})

type FigmaSiteConfiguration = {
  title?: string
  description?: string
  language?: string
  robots?: {
    index?: boolean
  }
  icons?: {
    icon?: string
  }
  openGraph?: {
    image?: string
  }
  analytics?: {
    googleAnalyticsId?: string
  }
  customScripts?: {
    headStart?: string
    headEnd?: string
    bodyStart?: string
    bodyEnd?: string
  }
  accessibility?: {
    addBypassLinks?: boolean
  }
}

/** Applies /.figma/make/site.json to the generated document shell. */
function figmaSiteConfiguration(config: FigmaSiteConfiguration): Plugin {
  function sanitizeHtmlValue(value: string | undefined): string {
    return value?.replace(/[^a-zA-Z0-9_-]/g, '') || ''
  }
  function escapeHtmlText(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }
  function replaceHtmlCommentSlot(html: string, slotName: string, content: string): string {
    return html.replace(`<!-- ${slotName} -->`, content)
  }

  const title = config.title ?? "HYDH₂O | Pure Water in Pure Glass"
  const description = config.description ?? ''
  // Imported HTML keeps its own favicon; new Makes default to the Make product icon.
  const favicon = config.icons?.icon ?? '/favicon.png?v=2'
  const socialImage = config.openGraph?.image ?? ''
  const language = sanitizeHtmlValue(config.language) || 'en'
  const googleAnalyticsId = sanitizeHtmlValue(config.analytics?.googleAnalyticsId)
  const headStart = config.customScripts?.headStart ?? ''
  const headEnd = config.customScripts?.headEnd ?? ''
  const bodyStart = config.customScripts?.bodyStart ?? ''
  const bodyEnd = config.customScripts?.bodyEnd ?? ''
  const robotsTxt = config.robots?.index === false ? 'User-agent: *\nDisallow: /\n' : ''

  return {
    name: 'figma-site-configuration',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!robotsTxt || req.url?.split('?')[0] !== '/robots.txt') return next()

        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.end(robotsTxt)
      })
    },
    generateBundle() {
      if (!robotsTxt) return

      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: robotsTxt,
      })
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        let result = html
        result = replaceHtmlCommentSlot(result, 'figma:lang', language)
        result = replaceHtmlCommentSlot(result, 'figma:title', escapeHtmlText(title))
        result = replaceHtmlCommentSlot(result, 'figma:head-start', headStart)
        result = replaceHtmlCommentSlot(result, 'figma:head-end', headEnd)
        result = replaceHtmlCommentSlot(result, 'figma:body-start', bodyStart)
        result = replaceHtmlCommentSlot(result, 'figma:body-end', bodyEnd)

        const tags: HtmlTagDescriptor[] = []
        if (description) {
          tags.push({ tag: 'meta', attrs: { name: 'description', content: description }, injectTo: 'head' })
        }
        if (config.robots?.index === false) {
          tags.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' }, injectTo: 'head' })
        }
        if (favicon) {
          tags.push({ tag: 'link', attrs: { rel: 'icon', href: favicon }, injectTo: 'head' })
        }
        if (title) {
          tags.push({ tag: 'meta', attrs: { property: 'og:title', content: title }, injectTo: 'head' })
        }
        if (description) {
          tags.push({ tag: 'meta', attrs: { property: 'og:description', content: description }, injectTo: 'head' })
        }
        if (socialImage) {
          tags.push(
            { tag: 'meta', attrs: { property: 'og:image', content: socialImage }, injectTo: 'head' },
            { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' },
            { tag: 'meta', attrs: { name: 'twitter:image', content: socialImage }, injectTo: 'head' },
          )
        }

        if (googleAnalyticsId) {
          tags.push(
            {
              tag: 'script',
              attrs: {
                async: true,
                src: `https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`,
              },
              injectTo: 'head',
            },
            {
              tag: 'script',
              children: `
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', ${JSON.stringify(googleAnalyticsId)});
`,
              injectTo: 'head',
            },
          )
        }

        if (config.accessibility?.addBypassLinks) {
          tags.push(
            {
              tag: 'style',
              children: `
  .figma-bypass-link {
    position: fixed;
    top: 8px;
    left: 8px;
    z-index: 2147483647;
    transform: translateY(-150%);
    border-radius: 6px;
    background: #111827;
    color: #fff;
    padding: 8px 12px;
    font: 600 14px/1.2 system-ui, sans-serif;
    text-decoration: none;
  }
  .figma-bypass-link:focus {
    transform: translateY(0);
  }
`,
              injectTo: 'head',
            },
            {
              tag: 'a',
              attrs: { class: 'figma-bypass-link', href: '#root' },
              children: 'Skip to content',
              injectTo: 'body-prepend',
            },
          )
        }

        return {
          html: result,
          tags,
        }
      },
    },
  }
}

/**
 * Replay the most recent build error to clients that connect after
 * it was first broadcast. Vite buffers an error payload only while
 * no clients are connected and clears the buffer on the first
 * reconnect (see `bufferedMessage` in `createWebSocketServer`), so
 * if the preview iframe reloads after Vite already delivered an
 * error to a live socket, the new socket misses the payload and
 * the overlay stays hidden even though the build is still broken.
 * We intercept `ws.send` to remember the latest error and replay
 * it on every new connection; the cache clears on a successful
 * `update` or `full-reload` so a stale overlay can't survive a
 * fixed build.
 */
function figmaErrorOverlayReplay(): Plugin {
  return {
    name: 'figma-error-overlay-replay',
    apply: 'serve',
    configureServer(server) {
      let lastError: object | null = null

      const origSend = server.ws.send.bind(server.ws) as (...args: any[]) => void
      server.ws.send = ((...args: any[]) => {
        const payload = args[0]
        if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
          const type = (payload as { type?: string }).type
          if (type === 'error') {
            lastError = payload as object
          } else if (type === 'update' || type === 'full-reload') {
            lastError = null
          }
        }
        return origSend(...args)
      }) as typeof server.ws.send

      server.ws.on('connection', (socket) => {
        if (lastError !== null) {
          socket.send(JSON.stringify(lastError))
        }
      })
    },
  }
}

/**
 * Reload when a module that previously defined a React Refresh boundary stops
 * defining one. This happens when an agent moves a component into a new file
 * and replaces the old module with a re-export:
 *
 *   export { default } from './app/App'
 *
 * Vite otherwise accepts the update using the previous module's HMR boundary,
 * but the re-export-only transform no longer registers a replacement for the
 * mounted component family. React reports a successful refresh while leaving
 * the old tree mounted until the page is reloaded.
 */
function figmaReactRefreshBoundaryFallback(): Plugin {
  type ModuleNode = import('vite').ModuleNode
  const hadRefreshBoundary = new Map<string, boolean>()
  const lostRefreshBoundaries = new Set<string>()
  let sendFullReload: (() => void) | null = null

  return {
    name: 'figma-react-refresh-boundary-fallback',
    apply: 'serve',
    enforce: 'post',
    configureServer(server) {
      sendFullReload = () => server.ws.send({ type: 'full-reload', path: '*' })
    },
    handleHotUpdate({ modules, server, timestamp }) {
      if (lostRefreshBoundaries.size === 0) return

      const visited = new Set<ModuleNode>()
      const pending = [...modules]
      while (pending.length > 0) {
        const current = pending.pop()
        if (!current || visited.has(current)) continue
        visited.add(current)

        const moduleId = current.id?.split('?')[0]
        if (moduleId && lostRefreshBoundaries.has(moduleId)) {
          const invalidated = new Set<ModuleNode>()
          for (const updatedModule of modules) {
            server.moduleGraph.invalidateModule(updatedModule, invalidated, timestamp, true)
          }
          sendFullReload?.()
          return []
        }

        pending.push(...current.importers)
      }
    },
    transform(code, id) {
      if (!/\.[jt]sx?(?:\?|$)/.test(id) || id.includes('/node_modules/')) return null

      const moduleId = id.split('?')[0] ?? id
      const hasRefreshBoundary = code.includes('registerExportsForReactRefresh')
      const previousHadRefreshBoundary = hadRefreshBoundary.get(moduleId)
      hadRefreshBoundary.set(moduleId, hasRefreshBoundary)

      if (hasRefreshBoundary) lostRefreshBoundaries.delete(moduleId)
      if (previousHadRefreshBoundary && !hasRefreshBoundary) {
        lostRefreshBoundaries.add(moduleId)
        queueMicrotask(() => sendFullReload?.())
      }

      return null
    },
  }
}

/**
 * Serves a blank render-target page at /.figma/make/kit.html that
 * the Figma preview script drives directly. The page exposes a
 * registry of every file matching `storiesGlob` on
 * window.__FIGMA__.stories so the design surface can dynamically
 * import + mount each entry into its own grid view.
 *
 * Dev-only: `apply: 'serve'` gates the plugin to `vite dev`. Prod
 * builds (`vite build`) skip it entirely so the route doesn't leak
 * into shipped bundles.
 */
function figmaMakeKitPlugin(options: { storiesGlob: string | string[] }): Plugin {
  const storiesGlob = Array.isArray(options.storiesGlob) ? options.storiesGlob : [options.storiesGlob]
  const ROUTE = '/.figma/make/kit.html'
  const VIRTUAL_ID = 'virtual:figma-stories'
  const RESOLVED_ID = '\0' + VIRTUAL_ID
  const STORIES_MODULE = `export const stories = import.meta.glob(${JSON.stringify(storiesGlob)})`
  const HTML_BOOTSTRAP = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body>
<div id="figma-make-kit-root"></div>
<script type="module">
  import { stories } from 'virtual:figma-stories'
  window.__FIGMA__ = Object.assign(window.__FIGMA__ ?? {}, { stories })
  window.dispatchEvent(new CustomEvent('figma.ready'))
</script>
</body>
</html>`

  return {
    name: 'figma-make-kit',
    apply: 'serve',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID
      return null
    },
    load(id) {
      if (id !== RESOLVED_ID) return null
      return STORIES_MODULE
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url || ''
        if (url.split('?')[0] !== ROUTE) return next()

        try {
          res.setHeader('Content-Type', 'text/html')
          res.end(await server.transformIndexHtml(url, HTML_BOOTSTRAP))
        } catch (err) {
          next(err as Error)
        }
      })
    },
  }
}

function hydh2oStorePlugin(env: Record<string, string> = {}): Plugin {
  const feedbacksCsvPath = path.resolve(__dirname, 'src/store/feedbacks.csv')
  const contactsCsvPath = path.resolve(__dirname, 'src/store/contacts.csv')

  function ensureFiles() {
    const storeDir = path.resolve(__dirname, 'src/store')
    if (!fs.existsSync(storeDir)) {
      fs.mkdirSync(storeDir, { recursive: true })
    }
    if (!fs.existsSync(feedbacksCsvPath)) {
      fs.writeFileSync(
        feedbacksCsvPath,
        'id,date,name,email,rating,category,feedback,recommend,status\n',
        'utf8'
      )
    }
    if (!fs.existsSync(contactsCsvPath)) {
      fs.writeFileSync(
        contactsCsvPath,
        'id,date,name,email,phone,topic,message,status\n',
        'utf8'
      )
    }
  }

  function parseCSV(content: string) {
    const lines = content.trim().split(/\r?\n/).filter((l) => l.trim().length > 0)
    if (lines.length === 0) return []
    const header = parseCSVRow(lines[0])
    const rows = []
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCSVRow(lines[i])
      const obj: Record<string, string> = {}
      header.forEach((h, idx) => {
        obj[h] = cols[idx] !== undefined ? cols[idx] : ''
      })
      rows.push(obj)
    }
    return rows
  }

  function parseCSVRow(row: string): string[] {
    const result: string[] = []
    let current = ''
    let inQuotes = false
    for (let i = 0; i < row.length; i++) {
      const char = row[i]
      if (char === '"') {
        if (inQuotes && row[i + 1] === '"') {
          current += '"'
          i++
        } else {
          inQuotes = !inQuotes
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current)
        current = ''
      } else {
        current += char
      }
    }
    result.push(current)
    return result
  }

  function escapeCSV(val: any): string {
    if (val === undefined || val === null) return ''
    const str = String(val)
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function toCSVRow(fields: any[]): string {
    return fields.map(escapeCSV).join(',')
  }

  function getMaxNumFromRows(rows: Record<string, string>[], prefix: string): number {
    let maxNum = 0
    const pattern = new RegExp(`^${prefix}-(\\d+)$`, 'i')
    for (const r of rows) {
      const match = (r.id || '').trim().match(pattern)
      if (match) {
        const n = parseInt(match[1], 10)
        if (n > maxNum) maxNum = n
      }
    }
    return maxNum
  }

  function getNextSequentialId(rows: Record<string, string>[], prefix: string): string {
    return `${prefix}-${getMaxNumFromRows(rows, prefix) + 1}`
  }

  function parseRatingNumber(val: any): number {
    if (typeof val === 'number') return Math.min(5, Math.max(1, val))
    const str = String(val || '5')
    const slash = str.match(/(\d)\s*\/\s*5/)
    if (slash) return Number(slash[1])
    const digit = str.match(/\b([1-5])\b/)
    return digit ? Number(digit[1]) : 5
  }

  function readJsonBody(req: any): Promise<any> {
    return new Promise((resolve) => {
      let data = ''
      req.on('data', (chunk: any) => {
        data += chunk
      })
      req.on('end', () => {
        try {
          resolve(JSON.parse(data))
        } catch {
          resolve({})
        }
      })
    })
  }

  function extractSheetId(sheetUrl: string | undefined): string {
    const match = (sheetUrl || '').match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/)
    return match ? match[1] : ''
  }

  const feedbacksSheetId = extractSheetId(env.GOOGLE_FEEDBACKS_SHEET_URL)
  const contactsSheetId = extractSheetId(env.GOOGLE_CONTACTS_SHEET_URL)

  function buildGasQuery(action: string, extra: Record<string, string> = {}): string {
    const params = new URLSearchParams({ action, ...extra })
    if (feedbacksSheetId) params.set('feedbacksSheetId', feedbacksSheetId)
    if (contactsSheetId) params.set('contactsSheetId', contactsSheetId)
    const sep = env.GOOGLE_SHEETS_WEBHOOK_URL.includes('?') ? '&' : '?'
    return `${env.GOOGLE_SHEETS_WEBHOOK_URL}${sep}${params.toString()}`
  }

  async function moderateFeedback(targetId: string, newStatus: 'APPROVED' | 'REJECTED') {
    ensureFiles()
    let found = false
    const rows = parseCSV(fs.readFileSync(feedbacksCsvPath, 'utf8'))
    const updatedRows = rows.map((r) => {
      if (r.id.toUpperCase() === targetId.toUpperCase()) {
        found = true
        return { ...r, status: newStatus }
      }
      return r
    })

    if (found) {
      const header = ['id', 'date', 'name', 'email', 'rating', 'category', 'feedback', 'recommend', 'status']
      const newContent = [
        toCSVRow(header),
        ...updatedRows.map((r) => toCSVRow(header.map((h) => r[h] ?? ''))),
      ].join('\n') + '\n'
      fs.writeFileSync(feedbacksCsvPath, newContent, 'utf8')
    }

    if (env.GOOGLE_SHEETS_WEBHOOK_URL) {
      try {
        const gasAction = newStatus === 'APPROVED' ? 'approve' : 'reject'
        const gasRes = await fetch(buildGasQuery(gasAction, { id: targetId, format: 'json' }))
        const gasJson = JSON.parse(await gasRes.text())
        if (gasJson?.success) found = true
      } catch {
      }
    }

    return found
  }

  function renderModerationHtml(targetId: string, newStatus: 'APPROVED' | 'REJECTED', found: boolean) {
    const isApproved = newStatus === 'APPROVED'
    const title = isApproved ? 'Review Approved!' : 'Review Rejected'
    const message = found
      ? `Review <span class="id-tag">${targetId}</span> has been marked as ${newStatus}${isApproved ? ' and is now live on the HYDH₂O website' : ''}.`
      : `Review <span class="id-tag">${targetId}</span> was not found in records.`

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${title} - HYDH₂O</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #030b1e; color: #fff; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
    .card { background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.18); border-radius: 24px; padding: 44px; max-width: 480px; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,0.5); }
    .badge { display: inline-block; padding: 6px 14px; background: rgba(6, 71, 245, 0.2); border: 1px solid #75a5ff; border-radius: 999px; font-size: 11px; font-weight: 600; text-transform: uppercase; color: #75a5ff; letter-spacing: 0.08em; margin-bottom: 20px; }
    h1 { font-size: 26px; margin: 0 0 14px; }
    p { color: #bfcef2; line-height: 1.6; margin: 0 0 20px; font-size: 15px; }
    .id-tag { font-family: monospace; background: rgba(255, 255, 255, 0.15); padding: 4px 10px; border-radius: 6px; color: #fff; font-weight: 600; }
    .btn { display: inline-block; background: #0647f5; color: white; padding: 12px 28px; border-radius: 999px; text-decoration: none; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; margin-top: 10px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Moderation Confirmed</div>
    <h1>${title}</h1>
    <p>${message}</p>
    <a href="/#feedback" class="btn">View on Website</a>
  </div>
</body>
</html>`
  }

  return {
    name: 'hydh2o-store-api',
    configureServer(server) {
      ensureFiles()

      let nextFbNum: number | null = null
      let nextCntNum: number | null = null

      const syncCountersFromGas = async () => {
        if (!env.GOOGLE_SHEETS_WEBHOOK_URL) return
        try {
          const res = await fetch(buildGasQuery('all'))
          const json = JSON.parse(await res.text())
          if (json?.success) {
            if (typeof json.nextFeedbackNum === 'number') {
              nextFbNum = Math.max(nextFbNum ?? 0, json.nextFeedbackNum)
            } else if (Array.isArray(json.data)) {
              nextFbNum = Math.max(nextFbNum ?? 0, getMaxNumFromRows(json.data, 'FB') + 1)
            }
            if (typeof json.nextContactNum === 'number') {
              nextCntNum = Math.max(nextCntNum ?? 0, json.nextContactNum)
            }
          }
        } catch {
        }
      }

      void syncCountersFromGas()

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
        const pathname = url.pathname

        if (req.method === 'GET' && pathname === '/api/sheets') {
          res.setHeader('Content-Type', 'application/json')
          res.end(
            JSON.stringify({
              success: true,
              feedbacksSheetUrl: env.GOOGLE_FEEDBACKS_SHEET_URL || '',
              contactsSheetUrl: env.GOOGLE_CONTACTS_SHEET_URL || '',
              webhookUrl: env.GOOGLE_SHEETS_WEBHOOK_URL || '',
            })
          )
          return
        }

        if (req.method === 'GET' && pathname === '/api/feedback/approved') {
          try {
            res.setHeader('Content-Type', 'application/json')
            res.setHeader('Cache-Control', 'no-store')

            if (env.GOOGLE_SHEETS_WEBHOOK_URL) {
              try {
                const gasRes = await fetch(buildGasQuery('approved'))
                const gasJson = JSON.parse(await gasRes.text())
                if (gasJson && gasJson.success && Array.isArray(gasJson.data)) {
                  if (typeof gasJson.nextFeedbackNum === 'number') {
                    nextFbNum = Math.max(nextFbNum ?? 0, gasJson.nextFeedbackNum)
                  }
                  if (typeof gasJson.nextContactNum === 'number') {
                    nextCntNum = Math.max(nextCntNum ?? 0, gasJson.nextContactNum)
                  }
                  res.end(JSON.stringify({ success: true, source: 'google-sheet', data: gasJson.data }))
                  return
                }
              } catch {
              }
            }

            ensureFiles()
            const rows = parseCSV(fs.readFileSync(feedbacksCsvPath, 'utf8'))
            const approved = rows
              .filter((r) => r.status && r.status.trim().toUpperCase() === 'APPROVED')
              .reverse()
              .map((r) => ({
                id: r.id,
                date: r.date,
                name: r.name,
                rating: parseRatingNumber(r.rating),
                category: r.category,
                feedback: r.feedback,
                recommend: r.recommend.trim().toLowerCase() === 'true',
                status: 'APPROVED',
              }))
            res.end(JSON.stringify({ success: true, source: 'local-csv', data: approved }))
            return
          } catch (err: any) {
            res.statusCode = 500
            res.end(JSON.stringify({ success: false, error: err.message }))
            return
          }
        }

        if (req.method === 'POST' && pathname === '/api/feedback') {
          try {
            ensureFiles()
            const body = await readJsonBody(req)
            const existingRows = parseCSV(fs.readFileSync(feedbacksCsvPath, 'utf8'))
            const date = body.date || new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC'
            const name = body.name || 'Anonymous'
            const email = body.email || ''
            const rating = body.rating || 5
            const category = body.category || 'Overall Experience'
            const feedback = body.feedback || ''
            const recommend = body.recommend ?? true
            const status = 'PENDING'
            const origin = body.origin || `http://${req.headers.host || 'localhost:8443'}`

            let id = body.id || ''
            let webhookForwarded = false
            let approveUrl = `${origin}/api/feedback/approve?id=${encodeURIComponent(id)}`
            let rejectUrl = `${origin}/api/feedback/reject?id=${encodeURIComponent(id)}`
            const sheetUrl = env.GOOGLE_FEEDBACKS_SHEET_URL || ''

            if (!id) {
              if (env.GOOGLE_SHEETS_WEBHOOK_URL && nextFbNum === null) {
                await syncCountersFromGas()
              }
              if (env.GOOGLE_SHEETS_WEBHOOK_URL && nextFbNum !== null) {
                id = `FB-${nextFbNum}`
                nextFbNum += 1
              } else {
                id = getNextSequentialId(existingRows, 'FB')
              }
            }

            if (env.GOOGLE_SHEETS_WEBHOOK_URL) {
              approveUrl = buildGasQuery('approve', { id })
              rejectUrl = buildGasQuery('reject', { id })
              webhookForwarded = true

              void fetch(env.GOOGLE_SHEETS_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  sheet: 'feedbacks',
                  id,
                  date,
                  name,
                  email,
                  rating,
                  category,
                  feedback,
                  recommend,
                  status,
                  origin,
                  feedbacksSheetId,
                }),
              })
                .then((webhookRes) => {
                  if (!webhookRes.ok) console.warn('Google Sheets webhook returned:', webhookRes.status)
                })
                .catch((webhookErr) => console.warn('Google Sheets webhook forward failed:', webhookErr))
            }

            const row = toCSVRow([id, date, name, email, rating, category, feedback, recommend, status])
            fs.appendFileSync(feedbacksCsvPath, row + '\n', 'utf8')

            res.setHeader('Content-Type', 'application/json')
            res.end(
              JSON.stringify({
                success: true,
                id,
                status: 'PENDING',
                webhookForwarded,
                approveUrl,
                rejectUrl,
                sheetUrl,
              })
            )
            return
          } catch (err: any) {
            res.statusCode = 500
            res.end(JSON.stringify({ success: false, error: err.message }))
            return
          }
        }

        if (pathname === '/api/feedback/approve' || pathname === '/api/feedback/reject') {
          try {
            const newStatus = pathname === '/api/feedback/approve' ? 'APPROVED' : 'REJECTED'
            const queryId = url.searchParams.get('id')
            const bodyId = req.method === 'POST' ? (await readJsonBody(req)).id : ''
            const targetId = queryId || bodyId

            if (!targetId) {
              res.statusCode = 400
              res.end('Missing id parameter')
              return
            }

            const found = await moderateFeedback(targetId, newStatus)
            if (req.headers.accept?.includes('application/json')) {
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: found, id: targetId, status: newStatus }))
              return
            }

            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(renderModerationHtml(targetId, newStatus, found))
            return
          } catch (err: any) {
            res.statusCode = 500
            res.end(err.message)
            return
          }
        }

        if (req.method === 'POST' && pathname === '/api/contact') {
          try {
            ensureFiles()
            const body = await readJsonBody(req)
            const existingRows = parseCSV(fs.readFileSync(contactsCsvPath, 'utf8'))
            const date = body.date || new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC'
            const name = body.name || ''
            const email = body.email || ''
            const phone = body.phone || ''
            const topic = body.topic || ''
            const message = body.message || ''
            const status = 'NEW'

            let id = body.id || ''
            if (!id) {
              if (env.GOOGLE_SHEETS_WEBHOOK_URL && nextCntNum !== null) {
                id = `CNT-${nextCntNum}`
                nextCntNum += 1
              } else {
                id = getNextSequentialId(existingRows, 'CNT')
                if (nextCntNum !== null) nextCntNum += 1
              }
            }

            let webhookForwarded = false
            const sheetUrl = env.GOOGLE_CONTACTS_SHEET_URL || ''
            if (env.GOOGLE_SHEETS_WEBHOOK_URL) {
              webhookForwarded = true
              void fetch(env.GOOGLE_SHEETS_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sheet: 'contacts', id, date, name, email, phone, topic, message, status, contactsSheetId }),
              })
                .then((webhookRes) => {
                  if (!webhookRes.ok) console.warn('Google Sheets contact webhook returned:', webhookRes.status)
                })
                .catch((webhookErr) => console.warn('Google Sheets contact webhook forward failed:', webhookErr))
            }

            const row = toCSVRow([id, date, name, email, phone, topic, message, status])
            fs.appendFileSync(contactsCsvPath, row + '\n', 'utf8')

            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ success: true, id, webhookForwarded, sheetUrl }))
            return
          } catch (err: any) {
            res.statusCode = 500
            res.end(JSON.stringify({ success: false, error: err.message }))
            return
          }
        }

        next()
      })
    },
  }
}
