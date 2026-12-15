;(function () {
  try {
    var saved = localStorage.getItem('gebeya-theme')
    var theme = saved === 'light' || saved === 'dark'
      ? saved
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    document.documentElement.setAttribute('data-theme', theme)
  } catch (_) {}

  window.addEventListener('DOMContentLoaded', function () {
    var stylesheet = document.querySelector('[data-deferred-stylesheet]')
    if (stylesheet) stylesheet.media = 'all'
  })

  if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {})
    })
  }
})()
