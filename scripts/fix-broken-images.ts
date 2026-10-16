import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY
const adminEmail = process.env.ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD

if (!supabaseUrl || !supabaseKey || !adminEmail || !adminPassword) {
  throw new Error('Set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, ADMIN_EMAIL, and ADMIN_PASSWORD in the environment before running this maintenance script.')
}

const supabase = createClient(supabaseUrl, supabaseKey)

// Category and product-specific high quality working image fallbacks (all tested 200 OK)
const PHOTO_MAP: { keywords: string[]; url: string }[] = [
  {
    keywords: ['yirgacheffe', 'single-origin'],
    url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600'
  },
  {
    keywords: ['sidamo', 'jimma', 'limmu', 'harrar', 'coffee', 'espresso', 'roast', 'bean'],
    url: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600'
  },
  {
    keywords: ['jebena', 'pot set', 'ceremony', 'cup'],
    url: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600'
  },
  {
    keywords: ['berbere', 'mitmita', 'pepper', 'curry'],
    url: 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=600'
  },
  {
    keywords: ['spice', 'cardamom', 'korerima', 'shiro', 'teff', 'flour'],
    url: 'https://images.unsplash.com/photo-1506368249639-73a05d6f6488?w=600'
  },
  {
    keywords: ['honey'],
    url: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=600'
  },
  {
    keywords: ['kibbeh', 'butter', 'oil'],
    url: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600'
  },
  {
    keywords: ['dress', 'kemis', 'wedding', 'habesha'],
    url: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600'
  },
  {
    keywords: ['netela', 'kuta', 'shawl', 'scarf', 'textile', 'cloth', 'cotton'],
    url: 'https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?w=600'
  },
  {
    keywords: ['basket', 'mesob', 'clay', 'pot', 'wood', 'craft', 'art', 'bowl', 'handicraft'],
    url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600'
  },
  {
    keywords: ['cross', 'pendant', 'jewelry', 'bracelet', 'cuff', 'necklace', 'earring', 'ring', 'silver', 'gold'],
    url: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600'
  },
  {
    keywords: ['leather', 'bag', 'wallet', 'shoe', 'belt', 'jacket'],
    url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600'
  }
]

function getReplacementUrl(name: string, categoryName?: string): string {
  const text = `${name} ${categoryName || ''}`.toLowerCase()
  for (const entry of PHOTO_MAP) {
    if (entry.keywords.some(k => text.includes(k))) {
      return entry.url
    }
  }
  return 'https://images.unsplash.com/photo-1511920170033-f8396924c348?w=600'
}

async function fixImages() {
  console.log('Signing into the configured maintenance account...')
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: adminEmail,
    password: adminPassword
  })

  if (authError || !authData.user) {
    console.error('Admin login failed:', authError?.message)
    process.exit(1)
  }
  console.log('✓ Maintenance account authenticated')

  console.log('Fetching products...')
  const { data: products, error: pError } = await supabase
    .from('products')
    .select('id, name, image_url, category:categories(name)')

  if (pError || !products) {
    console.error('Failed to fetch products:', pError?.message)
    process.exit(1)
  }

  console.log(`Checking ${products.length} products...`)

  let fixedCount = 0
  for (const p of products) {
    let isBroken = false
    try {
      const res = await fetch(p.image_url, { method: 'HEAD' })
      if (!res.ok) isBroken = true
    } catch {
      isBroken = true
    }

    if (isBroken) {
      const newUrl = getReplacementUrl(p.name, (p.category as any)?.name)
      const { error: uErr } = await supabase
        .from('products')
        .update({ image_url: newUrl })
        .eq('id', p.id)

      if (uErr) {
        console.error(`Failed to update ${p.name}:`, uErr.message)
      } else {
        fixedCount++
        console.log(`✓ Fixed [${p.name}] -> ${newUrl}`)
      }
    }
  }

  console.log(`\n🎉 Successfully fixed ${fixedCount} broken product images!`)
}

fixImages()
