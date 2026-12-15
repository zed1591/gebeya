import { useEffect } from 'react'

export interface SEOProps {
  title: string
  description?: string
  canonical?: string
  image?: string | null
  type?: 'website' | 'product' | 'article'
  noindex?: boolean
  schema?: Record<string, any> | Array<Record<string, any>>
}

const FALLBACK_ORIGIN = 'https://mudayhub-marketplace.onrender.com'

function getSiteOrigin(): string {
  const configured = import.meta.env.VITE_APP_URL?.trim().replace(/\/+$/, '')
  if (configured) return configured
  if (typeof window !== 'undefined' && window.location?.origin) return window.location.origin
  return FALLBACK_ORIGIN
}

const DEFAULT_DESCRIPTION = "MudayHub (ሙዳይ ሀብ) — The Digital Market at Your Doorstep. Shop Ethiopian coffee, traditional clothing, handicrafts, spices, and leather goods. Payment options are shown at checkout."

export default function SEO({
  title,
  description = DEFAULT_DESCRIPTION,
  canonical,
  image,
  type = 'website',
  noindex = false,
  schema
}: SEOProps) {
  useEffect(() => {
    const siteOrigin = getSiteOrigin()
    const defaultImage = `${siteOrigin}/logo-full.png`
    // 1. Update Document Title
    const formattedTitle = title.includes('MudayHub') ? title : `${title} | MudayHub — ሙዳይ ሀብ`
    document.title = formattedTitle

    // Helper to find or create a meta tag
    const setMetaTag = (attribute: string, attrValue: string, content: string) => {
      let tag = document.querySelector(`meta[${attribute}="${attrValue}"]`)
      if (!tag) {
        tag = document.createElement('meta')
        tag.setAttribute(attribute, attrValue)
        document.head.appendChild(tag)
      }
      tag.setAttribute('content', content)
    }

    // Helper to find or create a link tag
    const setLinkTag = (rel: string, href: string) => {
      let tag = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null
      if (!tag) {
        tag = document.createElement('link')
        tag.setAttribute('rel', rel)
        document.head.appendChild(tag)
      }
      tag.setAttribute('href', href)
    }

    // 2. Canonical URL
    const fullCanonical = canonical
      ? (canonical.startsWith('http') ? canonical : `${siteOrigin}${canonical.startsWith('/') ? '' : '/'}${canonical}`)
      : `${siteOrigin}${window.location.pathname}`
    setLinkTag('canonical', fullCanonical)

    // 3. Description & Robots
    setMetaTag('name', 'description', description)
    setMetaTag(
      'name',
      'robots',
      noindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    )

    // 4. Open Graph Tags
    const resolvedImage = image || defaultImage
    const fullImage = resolvedImage.startsWith('http')
      ? resolvedImage
      : `${siteOrigin}${resolvedImage.startsWith('/') ? '' : '/'}${resolvedImage}`
    setMetaTag('property', 'og:title', formattedTitle)
    setMetaTag('property', 'og:description', description)
    setMetaTag('property', 'og:url', fullCanonical)
    setMetaTag('property', 'og:image', fullImage)
    setMetaTag('property', 'og:type', type)
    setMetaTag('property', 'og:site_name', 'MudayHub Marketplace')

    // 5. Twitter Card Tags
    setMetaTag('name', 'twitter:card', 'summary_large_image')
    setMetaTag('name', 'twitter:title', formattedTitle)
    setMetaTag('name', 'twitter:description', description)
    setMetaTag('name', 'twitter:image', fullImage)

    // 6. JSON-LD Structured Data
    let scriptTag = document.getElementById('seo-structured-data') as HTMLScriptElement | null
    if (schema) {
      if (!scriptTag) {
        scriptTag = document.createElement('script')
        scriptTag.id = 'seo-structured-data'
        scriptTag.type = 'application/ld+json'
        document.head.appendChild(scriptTag)
      }
      scriptTag.textContent = JSON.stringify(schema)
    } else if (scriptTag) {
      scriptTag.remove()
    }

    return () => {
      // Clean up route-specific JSON-LD on unmount
      const tag = document.getElementById('seo-structured-data')
      if (tag) tag.remove()
    }
  }, [title, description, canonical, image, type, noindex, schema])

  return null
}
