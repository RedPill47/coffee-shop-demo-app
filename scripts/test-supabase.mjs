import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'
import { createClient } from '@supabase/supabase-js'

function loadEnv(filePath) {
  const content = readFileSync(filePath, 'utf8')
  const env = {}
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    let val = line.slice(eq + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    env[key] = val
  }
  return env
}

async function main() {
  const __filename = fileURLToPath(import.meta.url)
  const __dirname = dirname(__filename)
  const envPath = resolve(__dirname, '../.env')
  const env = loadEnv(envPath)

  const url = env.VITE_SUPABASE_URL
  const anon = env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !anon) {
    console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY in .env')
    process.exit(1)
  }

  const supabase = createClient(url, anon, {
    auth: { persistSession: false },
  })

  const results = { ok: true, checks: [] }

  const check = async (name, fn) => {
    try {
      await fn()
      results.checks.push({ name, ok: true })
    } catch (e) {
      results.ok = false
      results.checks.push({ name, ok: false, error: e.message || String(e) })
    }
  }

  await check('select categories (seeded 4)', async () => {
    const { data, error } = await supabase.from('categories').select('*')
    if (error) throw new Error(error.message)
    if (!Array.isArray(data) || data.length < 1) throw new Error('No categories returned')
    console.log(`categories: ${data.length}`)
  })

  await check('select items (>0)', async () => {
    const { data, error } = await supabase.from('items').select('id').limit(1)
    if (error) throw new Error(error.message)
    if (!data || data.length === 0) throw new Error('No items returned')
  })

  await check('select settings (singleton)', async () => {
    const { data, error } = await supabase.from('settings').select('*')
    if (error) throw new Error(error.message)
    if (!Array.isArray(data) || data.length < 1) throw new Error('No settings row')
  })

  await check('RLS: unauth insert into orders is blocked', async () => {
    const { error } = await supabase.from('orders').insert({
      customer_id: null,
      items: [],
      subtotal_cents: 0,
      tax_cents: 0,
      total_cents: 0,
      payment_method: 'cash',
      payment_status: 'unpaid',
      status: 'pending',
    })
    if (!error) throw new Error('Unexpectedly succeeded unauth orders insert')
    // Expecting a 401/permission denied due to RLS
  })

  console.log('\nTest summary:')
  for (const c of results.checks) {
    console.log(`- ${c.ok ? 'PASS' : 'FAIL'} ${c.name}${c.ok ? '' : ` -> ${c.error}`}`)
  }

  if (!results.ok) process.exit(2)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

