import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Security guard plugin to prevent information disclosure and return 404 for scanner probing routes
function securityGuardPlugin() {
  const SENSITIVE_ROOT_FILES = new Set([
    'package.json',
    'package-lock.json',
    'package',
    'docker-compose.yml',
    'docker-compose.dev.yml',
    'docker-compose.yaml',
    'dockerfile',
    'dockerfile.dev',
    'nginx.conf',
    'nginx-default.conf',
    'readme.md',
    'license',
    'security.md',
    'deployment.md',
    'production_checklist.md',
    'tsconfig.json',
    'tsconfig.build.json',
    'tsconfig.node.json',
    'vite.config.js',
    'vite.config.ts',
  ])

  const SENSITIVE_DIRS = new Set([
    'backend',
    'k8s',
    'monitoring',
    'scripts',
    'dist',
    'supabase',
  ])

  const SENSITIVE_EXTENSIONS = /\.(php|phtml|py|pyc|rb|pl|cgi|sh|bash|exe|dll|bat|cmd|asp|aspx|jsp|jspx|do|action|bak|old|orig|swp|swo|sql|db|sqlite|log|ini|cfg|env|cert|crt|key|pem|wadl|yml|yaml)$/i

  return {
    name: 'security-guard-middleware',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = (req.url || '').split('?')[0].split('#')[0]
        let decoded = rawUrl
        try {
          decoded = decodeURIComponent(rawUrl)
        } catch {
          res.statusCode = 400
          res.setHeader('Content-Type', 'text/plain')
          return res.end('Bad Request')
        }
        decoded = decoded.toLowerCase()

        // 1. Block path traversal attempts
        if (decoded.includes('..') || rawUrl.includes('..') || decoded.includes('\0')) {
          res.statusCode = 403
          res.setHeader('Content-Type', 'text/plain')
          return res.end('Forbidden')
        }

        // 2. Block dotfiles & dot-prefixed paths
        const segments = decoded.split('/').filter(Boolean)
        const hasDotPrefix = segments.some(seg => seg.startsWith('.') && seg !== '.vite')
        if (hasDotPrefix || decoded.startsWith('/.')) {
          res.statusCode = 403
          res.setHeader('Content-Type', 'text/plain')
          return res.end('Forbidden')
        }

        // 3. Block sensitive root configuration and deployment files
        const lastSegment = segments[segments.length - 1] || ''
        const rootPath = decoded.replace(/^\//, '')
        if (SENSITIVE_ROOT_FILES.has(lastSegment) || SENSITIVE_ROOT_FILES.has(rootPath)) {
          res.statusCode = 403
          res.setHeader('Content-Type', 'text/plain')
          return res.end('Forbidden')
        }

        // 4. Block access to non-public server and infrastructure directories
        if (segments.length > 0 && SENSITIVE_DIRS.has(segments[0])) {
          res.statusCode = 403
          res.setHeader('Content-Type', 'text/plain')
          return res.end('Forbidden')
        }

        // 5. Block backend script, binary, cert, and database extensions
        if (SENSITIVE_EXTENSIONS.test(decoded)) {
          res.statusCode = 404
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify({ error: 'Not Found', statusCode: 404 }))
        }

        // 6. Block API and Swagger / probing routes from falling back to SPA index.html (200 OK)
        if (decoded.startsWith('/api') || decoded.startsWith('/swagger')) {
          res.statusCode = 404
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify({ error: 'Not Found', statusCode: 404 }))
        }

        // 7. Ingress security headers
        res.setHeader('X-Content-Type-Options', 'nosniff')
        res.setHeader('X-Frame-Options', 'DENY')
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
        res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), usb=()')

        next()
      })
    }
  }
}

function canonicalOriginPlugin() {
  return {
    name: 'canonical-origin-html',
    transformIndexHtml(html: string) {
      const configured = (process.env.VITE_APP_URL || '').trim().replace(/\/+$/, '')
      if (!configured) return html
      return html.replaceAll('https://mudayhub-marketplace.onrender.com', configured)
    },
  }
}

export default defineConfig({
  plugins: [react(), securityGuardPlugin(), canonicalOriginPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-router')) return 'react-vendor'
          if (id.includes('node_modules/@supabase')) return 'supabase'
          if (id.includes('node_modules/lucide-react')) return 'icons'
          if (id.includes('node_modules')) return 'vendor'
        },
      },
    },
  },
  server: {
    port: 3000,
    host: true,
  }
})
