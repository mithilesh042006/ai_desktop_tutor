// Persists the Supabase auth session encrypted with Electron safeStorage
// (Windows DPAPI), instead of renderer localStorage.
import { app, safeStorage } from 'electron'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'

const file = () => join(app.getPath('userData'), 'auth-store.json')
let cache: Record<string, string> | null = null
const memoryOnly = new Map<string, string>()

function load(): Record<string, string> {
  if (cache) return cache
  try {
    cache = JSON.parse(readFileSync(file(), 'utf8')) as Record<string, string>
  } catch {
    cache = {}
  }
  return cache
}

function save() {
  mkdirSync(dirname(file()), { recursive: true })
  writeFileSync(file(), JSON.stringify(cache ?? {}), { encoding: 'utf8', mode: 0o600 })
}

const KEY_RE = /^[\w.:-]{1,200}$/

export function getItem(key: string): string | null {
  if (!KEY_RE.test(key)) return null
  if (!safeStorage.isEncryptionAvailable()) return memoryOnly.get(key) ?? null
  const enc = load()[key]
  if (!enc) return null
  try {
    return safeStorage.decryptString(Buffer.from(enc, 'base64'))
  } catch {
    return null
  }
}

export function setItem(key: string, value: string): void {
  if (!KEY_RE.test(key) || value.length > 200_000) return
  if (!safeStorage.isEncryptionAvailable()) {
    // Never write tokens to disk unencrypted; keep them for this run only.
    memoryOnly.set(key, value)
    return
  }
  load()[key] = safeStorage.encryptString(value).toString('base64')
  save()
}

export function removeItem(key: string): void {
  memoryOnly.delete(key)
  const store = load()
  if (key in store) {
    delete store[key]
    save()
  }
}
