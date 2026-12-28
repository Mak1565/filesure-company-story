import { defineConfig } from 'vitest/config'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { PreviewServer, ViteDevServer } from 'vite'
import filings from './api/filings.js'
import { baselineHash } from './src/data/publication.js'

// Exercise the same handler locally without a linked Vercel project.
function localApi(server: ViteDevServer | PreviewServer) {
  server.middlewares.use('/api/filings', async (req, res) => {
    if (req.method === 'GET' && !process.env.FILESURE_READER_URL) {
      // Static preview. No publication has been configured for this process.
      res.writeHead(204, { 'Cache-Control': 'no-store' }).end()
      return
    }
    const headers = new Headers()
    const tag = req.headers['if-none-match']
    if (tag) headers.set('If-None-Match', tag)
    const response = await filings.fetch(new Request('http://localhost/api/filings', {
      method: req.method ?? 'GET', headers,
    }))
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  })
}

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'local-filings',
    async buildStart() {
      for (const file of ['filings.json', 'public/data/filings.json']) {
        if (createHash('sha256').update(await readFile(file)).digest('hex') !== baselineHash) {
          this.error('The immutable baseline changed in ' + file)
        }
      }
    },
    configureServer: localApi,
    configurePreviewServer: localApi,
  }],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'charts', test: /node_modules[\\/]recharts/ }],
        },
      },
    },
  },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
})
