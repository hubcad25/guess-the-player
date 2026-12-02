import fs from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const GOLDEN = new URL('../validation/golden.json', import.meta.url)

// Dev seulement : la page /label lit et écrit le golden dataset (validation/golden.json).
const golden = {
  name: 'golden',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__golden', (req, res) => {
      if (req.method === 'POST') {
        let body = ''
        req.on('data', (chunk) => (body += chunk))
        req.on('end', () => {
          fs.writeFileSync(GOLDEN, JSON.stringify(JSON.parse(body), null, 1))
          res.end('ok')
        })
        return
      }
      res.setHeader('Content-Type', 'application/json')
      res.end(fs.readFileSync(GOLDEN))
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), golden],
})
