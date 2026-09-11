#!/usr/bin/env node
/**
 * Applies a migration SQL file to the remote Supabase project using the
 * Postgres REST endpoint.
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY in .env (see .env.example).
 *
 * Usage:
 *   node scripts/apply-migration.mjs supabase/migrations/20260814120000_012_missing_features.sql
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

async function main() {
  const file = process.argv[2]
  if (!file) {
    console.error('Usage: node scripts/apply-migration.mjs <path-to-sql>')
    process.exit(1)
  }

  const { url, serviceKey } = loadEnv()
  if (!url || !serviceKey) {
    console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env')
    process.exit(1)
  }

  const sql = readFileSync(join(root, file), 'utf8')

  const res = await fetch(`${url}/pg/v1/query`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  })

  const body = await res.json()
  if (!res.ok) {
    console.error('Migration failed:')
    console.error(JSON.stringify(body, null, 2))
    process.exit(1)
  }
  console.log(`Applied ${file}`)
}

main().catch(console.error)
