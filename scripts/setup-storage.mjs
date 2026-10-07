#!/usr/bin/env node
/**
 * Creates the public storage buckets used by the marketplace.
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY in .env (see .env.example).
 *
 * Usage:
 *   node scripts/setup-storage.mjs
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function loadEnv() {
  const env = readFileSync(join(root, '.env'), 'utf8')
  const get = (k) => env.split('\n').find((l) => l.startsWith(k))?.split('=').slice(1).join('=') ?? ''
  return { url: get('VITE_SUPABASE_URL'), serviceKey: get('SUPABASE_SERVICE_ROLE_KEY') }
}

const BUCKETS = [
  { name: 'product-images', public: true },
  { name: 'vendor-images', public: true },
]

async function main() {
  const { url, serviceKey } = loadEnv()
  if (!url || !serviceKey) {
    console.error('❌ Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env')
    console.log('\nTo set up storage buckets:')
    console.log('Option 1: Add SUPABASE_SERVICE_ROLE_KEY to your .env from Supabase Dashboard > Settings > API')
    console.log('Option 2: Run supabase/migrations/20261006000000_storage_buckets_setup.sql in the Supabase Dashboard SQL Editor\n')
    process.exit(1)
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  for (const bucket of BUCKETS) {
    const res = await fetch(`${url}/storage/v1/bucket`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ id: bucket.name, name: bucket.name, public: bucket.public }),
    })
    if (res.ok) {
      console.log(`Created bucket "${bucket.name}"`)
    } else {
      const err = await res.json()
      if (String(err.message).includes('already')) {
        console.log(`Bucket "${bucket.name}" already exists`)
      } else {
        console.error(`Failed to create "${bucket.name}":`, err.message)
      }
    }
  }
}

main().catch(console.error)
