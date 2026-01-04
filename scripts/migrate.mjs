import { readFileSync, existsSync, readdirSync } from 'fs'
import { spawn } from 'child_process'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

function loadEnv(filePath) {
  const env = {}
  try {
    const content = readFileSync(filePath, 'utf8')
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
  } catch (e) {
    // ignore
  }
  return env
}

function run(cmd, args, opts = {}) {
  return new Promise((resolvePromise, reject) => {
    const stdio = opts.input ? ['pipe', 'inherit', 'inherit'] : 'inherit'
    const child = spawn(cmd, args, { stdio, shell: process.platform === 'win32', ...opts })
    if (opts.input && child.stdin) {
      child.stdin.write(opts.input)
      child.stdin.end()
    }
    child.on('close', (code) => {
      if (code === 0) resolvePromise()
      else reject(new Error(`${cmd} ${args.join(' ')} failed with code ${code}`))
    })
  })
}

async function main() {
  const __filename = fileURLToPath(import.meta.url)
  const __dirname = dirname(__filename)
  const projectRoot = resolve(__dirname, '..')
  const envPath = resolve(projectRoot, '.env')
  const env = loadEnv(envPath)

  const url = env.VITE_SUPABASE_URL
  if (!url) {
    console.error('VITE_SUPABASE_URL is missing in .env')
    process.exit(1)
  }
  const host = new URL(url).host // e.g. quroofukofojobzgocsu.supabase.co
  const projectRef = host.split('.')[0]
  if (!projectRef) {
    console.error('Could not derive project ref from VITE_SUPABASE_URL')
    process.exit(1)
  }

  // Resolve CLI command (supports local binary in project root)
  const localExe = process.platform === 'win32' ? resolve(projectRoot, 'supabase.exe') : resolve(projectRoot, 'supabase')
  const cliCmd = existsSync(localExe) ? localExe : 'supabase'

  // Check CLI
  try {
    await run(cliCmd, ['--version'])
  } catch (e) {
    console.error('Supabase CLI not found. Install it and login:')
    console.error('- Windows: winget install supabase.cli')
    console.error('- macOS: brew install supabase/tap/supabase')
    console.error('- Else: https://supabase.com/docs/guides/cli')
    process.exit(1)
  }

  // If access token is provided in env, perform a non-interactive login first
  const token = process.env.SUPABASE_ACCESS_TOKEN || env.SUPABASE_ACCESS_TOKEN
  if (token) {
    try {
      await run(cliCmd, ['login', '--token', token], { cwd: projectRoot })
    } catch (e) {
      console.error('Login with provided SUPABASE_ACCESS_TOKEN failed:', e.message)
      process.exit(1)
    }
  }

  // Link project (idempotent)
  await run(cliCmd, ['--yes', 'link', '--project-ref', projectRef], { cwd: projectRoot })

  // Determine if baseline should be skipped
  const migrationsDir = resolve(projectRoot, 'supabase', 'migrations')
  const files = readdirSync(migrationsDir).filter((f) => f.toLowerCase().endsWith('.sql')).sort()
  const skipBase = (process.env.SKIP_BASE_MIGRATION || env.SKIP_BASE_MIGRATION || '').toLowerCase() === 'true'

  if (skipBase && files.length > 0) {
    const base = files[0]
    const version = base.split('_')[0]
    if (/^\d+$/.test(version)) {
      console.log(`Marking baseline migration as applied (version: ${version})`)
      await run(cliCmd, ['--yes', 'migration', 'repair', version, '--status', 'applied'], { cwd: projectRoot })
    }
  }

  // Push remaining migrations normally
  await run(cliCmd, ['--yes', 'db', 'push'], { cwd: projectRoot })

  // Optionally set staff code from .env (STAFF_SIGNUP_CODE)
  const code = env.STAFF_SIGNUP_CODE
  if (code && code !== 'CHANGE-ME-STAFF-CODE') {
    const sql = `update public.settings set staff_signup_code = '${code.replace(/'/g, "''")}';\n`
    // Use snippets create+download is overkill; staff code can wait if push succeeded.
    console.log('Remember to set staff_signup_code if not already:')
    console.log('  update public.settings set staff_signup_code = \'' + code + '\';')
  }

  console.log('Migrations applied successfully.')
}

main().catch((e) => {
  console.error(e.message || e)
  process.exit(1)
})
