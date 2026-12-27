/**
 * Shared image resolution & fallback helpers for MudayHub Marketplace.
 * Maps known-broken (404) or off-topic/trademarked seeded URLs to verified
 * marketplace imagery and handles arbitrary product categories dynamically.
 */

export const ETHIOPIAN_LEATHER_BAG_IMAGE = '/images/ethiopian-leather-bag.jpg'
export const ETHIOPIAN_COFFEE_IMAGE = '/images/ethiopian-coffee.jpg'
export const ETHIOPIAN_SPICES_IMAGE = 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600'
export const ETHIOPIAN_SPICES_ALT_IMAGE = 'https://images.unsplash.com/photo-1506368249639-73a05d6f6488?w=600'
export const ETHIOPIAN_HANDICRAFTS_IMAGE = 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=600'
export const ETHIOPIAN_CLOTHING_IMAGE = 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600'
export const ETHIOPIAN_JEWELRY_IMAGE = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600'
export const ETHIOPIAN_JEWELRY_ALT_IMAGE = 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600'
export const ETHIOPIAN_ART_IMAGE = 'https://images.unsplash.com/photo-1547826039-bfc35e0f1ea8?w=600'
export const ETHIOPIAN_DECOR_IMAGE = 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600'
export const ETHIOPIAN_MUSIC_IMAGE = 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600'
export const ELECTRONICS_IMAGE = '/images/hero-electronics.jpg'
export const INDUSTRIAL_TOOLS_IMAGE = '/images/hero-industrial-tools.jpg'
export const HARDWARE_TECH_IMAGE = '/images/hero-circuit-tech.webp'

export const BRANDED_SVG_FALLBACK =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"%3E%3Cdefs%3E%3ClinearGradient id="g" x1="0%25" y1="0%25" x2="100%25" y2="100%25"%3E%3Cstop offset="0%25" stop-color="%23111111"/%3E%3Cstop offset="100%25" stop-color="%230F766E"/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width="600" height="600" fill="%23F4F4F5"/%3E%3Ccircle cx="300" cy="270" r="70" fill="url(%23g)" opacity="0.15"/%3E%3Cpath d="M260 250h80v70c0 10-8 18-18 18h-44c-10 0-18-8-18-18v-70z" fill="none" stroke="%23111111" stroke-width="8" stroke-linecap="round"/%3E%3Cpath d="M280 250v-20c0-11 9-20 20-20s20 9 20 20v20" fill="none" stroke="%23111111" stroke-width="8" stroke-linecap="round"/%3E%3Ctext x="300" y="390" text-anchor="middle" fill="%23111111" font-family="system-ui, sans-serif" font-weight="700" font-size="24"%3EMudayHub Marketplace%3C/text%3E%3C/svg%3E'

// Neutral branded fallback so arbitrary new categories (electronics, books, etc.)
// never show an unrelated coffee or craft photo when an image is missing.
export const DEFAULT_MARKETPLACE_IMAGE = BRANDED_SVG_FALLBACK

const CATEGORY_FALLBACK_MAP: { keywords: string[]; url: string }[] = [
  {
    keywords: ['electron', 'laptop', 'computer', 'phone', 'tablet', 'audio', 'headphone', 'camera', 'gadget', 'smartwatch', 'tech', 'cable', 'charger'],
    url: ELECTRONICS_IMAGE,
  },
  {
    keywords: ['circuit', 'pcb', 'chip', 'sensor', 'component', 'semiconductor', 'solar', 'power supply', 'adapter'],
    url: HARDWARE_TECH_IMAGE,
  },
  {
    keywords: ['tool', 'industrial', 'manufactur', 'hardware', 'drill', 'wrench', 'machin', 'workshop', 'construction', 'safety', 'equipment', 'factory', 'wholesale'],
    url: INDUSTRIAL_TOOLS_IMAGE,
  },
  {
    keywords: ['coffee', 'jebena', 'yirgacheffe', 'sidamo', 'jimma', 'limmu', 'harrar', 'roast', 'bean', 'espresso', 'tea'],
    url: ETHIOPIAN_COFFEE_IMAGE,
  },
  {
    keywords: ['berbere', 'spice', 'mitmita', 'cardamom', 'korerima', 'shiro', 'pepper', 'curry', 'teff', 'flour', 'food', 'grocery', 'pantry'],
    url: ETHIOPIAN_SPICES_IMAGE,
  },
  {
    keywords: ['honey', 'kibbeh', 'butter', 'oil', 'condiment'],
    url: ETHIOPIAN_SPICES_ALT_IMAGE,
  },
  {
    keywords: ['leather', 'bag', 'wallet', 'shoe', 'loafer', 'belt', 'handbag', 'backpack', 'journal', 'messenger', 'luggage'],
    url: ETHIOPIAN_LEATHER_BAG_IMAGE,
  },
  {
    keywords: ['dress', 'kemis', 'netela', 'kuta', 'shawl', 'cloth', 'scarf', 'textile', 'cotton', 'habesha', 'wedding', 'tibeb', 'fashion', 'apparel', 'shirt', 'jacket', 'wear'],
    url: ETHIOPIAN_CLOTHING_IMAGE,
  },
  {
    keywords: ['basket', 'mesob', 'clay', 'pot', 'wood', 'craft', 'bowl', 'handicraft', 'ceramic', 'kitchen', 'tableware'],
    url: ETHIOPIAN_HANDICRAFTS_IMAGE,
  },
  {
    keywords: ['jewelry', 'bracelet', 'necklace', 'earring', 'ring', 'silver', 'gold', 'cuff', 'cross', 'pendant', 'anklet', 'watch', 'accessor'],
    url: ETHIOPIAN_JEWELRY_IMAGE,
  },
  {
    keywords: ['music', 'krar', 'masinko', 'begena', 'drum', 'negarit', 'washint', 'flute', 'instrument', 'guitar'],
    url: ETHIOPIAN_MUSIC_IMAGE,
  },
  {
    keywords: ['art', 'painting', 'portrait', 'icon', 'canvas', 'print'],
    url: ETHIOPIAN_ART_IMAGE,
  },
  {
    keywords: ['decor', 'cushion', 'runner', 'carpet', 'blanket', 'curtain', 'plate', 'home', 'living', 'furniture'],
    url: ETHIOPIAN_DECOR_IMAGE,
  },
]

/**
 * Legacy seeded Unsplash photo IDs that either return HTTP 404, carry third-party
 * luxury brand logos (e.g. Gucci GG / Ferragamo), or depict unrelated stock scenes.
 */
const LEGACY_PHOTO_OVERRIDES: Record<string, string> = {
  // Trademarked luxury logo bags -> authentic unbranded handcrafted leather bag
  'photo-1548036328-c9fa89d128fa': ETHIOPIAN_LEATHER_BAG_IMAGE,
  'photo-1584917865442-de89df76afd3': ETHIOPIAN_LEATHER_BAG_IMAGE,

  // Mismatched stock photos
  'photo-1599940824399-b87987ceb72a': ETHIOPIAN_SPICES_IMAGE, // was pine forest
  'photo-1607083206869-4c7672e72a8a': ETHIOPIAN_CLOTHING_IMAGE, // was "SALE 50%" gift bags
  'photo-1509631179647-0177331693ae': ETHIOPIAN_CLOTHING_IMAGE, // was neon "good vibes only"

  // Broken 404 Unsplash IDs from initial database seeds
  'photo-1596040033229-a9821ebd055f': ETHIOPIAN_SPICES_IMAGE,
  'photo-1559056199-641a0ac8dc55': ETHIOPIAN_COFFEE_IMAGE,
  'photo-1594938328870-9623159c59b2': ETHIOPIAN_CLOTHING_IMAGE,
  'photo-1622467827417-9bc5900d0654': ETHIOPIAN_HANDICRAFTS_IMAGE,
  'photo-1584100935957-c19342f1368c': ETHIOPIAN_DECOR_IMAGE,
  'photo-1558171813-4c088b5d3ac7': ETHIOPIAN_CLOTHING_IMAGE,
  'photo-1579783902614-a3fec3937b99': ETHIOPIAN_ART_IMAGE,
  'photo-1442512539908-8442589d6f44': ETHIOPIAN_COFFEE_IMAGE,
  'photo-1497935586323-64fc4e1ff4a2': ETHIOPIAN_COFFEE_IMAGE,
  'photo-1498804292575-91c4e00be8c8': ETHIOPIAN_COFFEE_IMAGE,
  'photo-1587734195503-6dd570b28c3e': ETHIOPIAN_COFFEE_IMAGE,
  'photo-1511381939415-e440469dc0e8': ETHIOPIAN_SPICES_ALT_IMAGE,
  'photo-1599909533681-74d021a2a7a5': ETHIOPIAN_SPICES_ALT_IMAGE,
  'photo-1574323347408-f5d8d98a9c6b': ETHIOPIAN_SPICES_ALT_IMAGE,
  'photo-1587069682566-05ab25726977': ETHIOPIAN_SPICES_ALT_IMAGE,
  'photo-1550585179-0adedbb284e5': ETHIOPIAN_SPICES_ALT_IMAGE,
  'photo-1565193566173-ff5027f98658': ETHIOPIAN_HANDICRAFTS_IMAGE,
  'photo-1555041469-a586e88a7d6f': ETHIOPIAN_HANDICRAFTS_IMAGE,
  'photo-1590794056226-79aff3794f77': ETHIOPIAN_HANDICRAFTS_IMAGE,
  'photo-1568252542512-036d7f6c1d37': ETHIOPIAN_CLOTHING_IMAGE,
  'photo-1602407294553-6dd570b28c3e': ETHIOPIAN_CLOTHING_IMAGE,
  'photo-1553062407-989b8f442ec8': ETHIOPIAN_LEATHER_BAG_IMAGE,
  'photo-1624222247347-616ac9a4e3d7': ETHIOPIAN_LEATHER_BAG_IMAGE,
  'photo-1627123414589-7dac6416c8e2': ETHIOPIAN_LEATHER_BAG_IMAGE,
  'photo-1614252368475-3f50d3f4a4a7': ETHIOPIAN_LEATHER_BAG_IMAGE,
  'photo-1544816155-57c641079c77': ETHIOPIAN_LEATHER_BAG_IMAGE,
  'photo-1573408301185-9146fe04a0c9': ETHIOPIAN_JEWELRY_ALT_IMAGE,
  'photo-1535632787350-0aa726c3c5a5': ETHIOPIAN_JEWELRY_ALT_IMAGE,
  'photo-1605100804763-b787b74b9647': ETHIOPIAN_JEWELRY_IMAGE,
  'photo-1600166895473-c1e1b2e2d0de': ETHIOPIAN_DECOR_IMAGE,
  'photo-1578749436536-a8613e42cc0f': ETHIOPIAN_HANDICRAFTS_IMAGE,
  'photo-1544457070-4cd773db4931': ETHIOPIAN_DECOR_IMAGE,
  'photo-1578301978690-9c6ab0f5fd40': ETHIOPIAN_ART_IMAGE,
  'photo-1519892300165-cb5546738e0a': ETHIOPIAN_MUSIC_IMAGE,
}

export function getFallbackForHint(hint = ''): string {
  const lower = hint.toLowerCase()
  for (const entry of CATEGORY_FALLBACK_MAP) {
    if (entry.keywords.some(keyword => lower.includes(keyword))) {
      return entry.url
    }
  }
  return DEFAULT_MARKETPLACE_IMAGE
}

export function resolveMarketplaceImageUrl(src?: string | null, contextHint = ''): string {
  const trimmed = (src || '').trim()
  if (!trimmed) {
    return getFallbackForHint(contextHint)
  }

  // Spread distinct verified photos across known duplicated/legacy seed URLs BEFORE collapsing
  // all legacy IDs to a single fallback, so Backpack/Wallet/Belt/Loafers/Journal each look unique.
  const isLegacyOrDupe =
    Object.keys(LEGACY_PHOTO_OVERRIDES).some(id => trimmed.includes(id)) ||
    trimmed.includes('photo-1509042239860-f550ce710b93') ||
    trimmed.includes('photo-1513519245088-0e12902e5a38') ||
    trimmed.includes('photo-1558769132-cb1aea458c5e') ||
    trimmed.includes('photo-1506368249639-73a05d6f6488') ||
    trimmed.includes('photo-1514432324607-a09d9b4aefdd')

  if (isLegacyOrDupe && contextHint) {
    const h = contextHint.toLowerCase()
    if (/wedding band|gold wedding/.test(h)) return 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80'
    if (/coffee table/.test(h)) return 'https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=900&q=80'
    if (/wooden bowl/.test(h)) return 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=80'
    if (/large mesob|medium decorative/.test(h)) return 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=80'
    if (/small ethiopian basket/.test(h)) return '/images/editorial-ceramics.jpg'
    if (/cushion/.test(h)) return 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=900&q=80'
    if (/table runner/.test(h)) return 'https://images.unsplash.com/photo-1615529328331-f8917597711f?auto=format&fit=crop&w=900&q=80'
    if (/carpet|rug/.test(h)) return 'https://images.unsplash.com/photo-1600166898405-da9535204843?auto=format&fit=crop&w=900&q=80'
    if (/curtain/.test(h)) return 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80'
    if (/decorative plate/.test(h)) return 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=900&q=80'
    if (/village painting/.test(h)) return '/images/hero-decor-studio.webp'
    if (/washint|flute|negarit|drum/.test(h)) return 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?auto=format&fit=crop&w=900&q=80'
    if (/green unroasted|harrar coffee|sidamo coffee/.test(h)) return 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=900&q=80'
    if (/coffee gift set/.test(h)) return '/images/hero-coffee-ritual.webp'
    if (/jebena/.test(h)) return '/images/ethiopian-coffee.jpg'
    if (/limmu/.test(h)) return 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=900&q=80'
    if (/white honey/.test(h)) return 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=900&q=80'
    if (/bird pepper|mitmita/.test(h)) return 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=900&q=80'
    if (/cardamom|spice collection/.test(h)) return 'https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=900&q=80'
    if (/leather journal|bound leather/.test(h)) return 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80'
    if (/leather backpack|leather belt/.test(h)) return 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80'
    if (/leather loafers/.test(h)) return 'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=900&q=80'
    if (/bifold wallet|leather wallet/.test(h)) return 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80'
  }

  for (const [legacyId, replacement] of Object.entries(LEGACY_PHOTO_OVERRIDES)) {
    if (trimmed.includes(legacyId)) {
      return replacement
    }
  }

  // Legacy maintenance scripts used a generic coffee portafilter photo as a global default
  if (
    trimmed.includes('photo-1511920170033-f8396924c348') &&
    contextHint &&
    !/coffee|espresso|roast|bean|jebena/i.test(contextHint)
  ) {
    return getFallbackForHint(contextHint)
  }

  return trimmed
}

/** Pick an icon/emoji badge dynamically for any category name. */
export function getCategoryEmoji(categoryName = ''): string {
  const lower = categoryName.toLowerCase()
  if (/coffee|tea|beverage|drink/.test(lower)) return '☕'
  if (/cloth|fashion|apparel|wear|textile|dress/.test(lower)) return '👗'
  if (/handicraft|craft|pottery|art|painting/.test(lower)) return '🏺'
  if (/spice|food|grocery|honey|pantry/.test(lower)) return '🌶️'
  if (/leather|shoe|bag|luggage/.test(lower)) return '👜'
  if (/jewel|watch|accessor/.test(lower)) return '💎'
  if (/electron|tech|phone|laptop|computer|audio|gadget/.test(lower)) return '💻'
  if (/home|decor|furniture|kitchen|living/.test(lower)) return '🛋️'
  if (/music|instrument/.test(lower)) return '🎵'
  if (/beauty|cosmetic|skin|care|health/.test(lower)) return '✨'
  if (/book|office|stationery|media/.test(lower)) return '📚'
  if (/sport|fitness|outdoor/.test(lower)) return '🏃'
  return '🛍️'
}
