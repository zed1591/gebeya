import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './lib/i18n'
import App from './App'
import './index.css'
import { initErrorTracking } from './lib/errorTracker'

initErrorTracking()

// Register service worker in production only; clean up in development to prevent stale caches
if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    })
  } else {
    navigator.serviceWorker.getRegistrations().then(registrations => {
      for (const reg of registrations) {
        reg.unregister().catch(() => {})
      }
    }).catch(() => {})
    if (typeof caches !== 'undefined') {
      caches.keys().then(keys => {
        for (const key of keys) {
          caches.delete(key).catch(() => {})
        }
      }).catch(() => {})
    }
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
