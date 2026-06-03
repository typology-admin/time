#!/usr/bin/env node
import { existsSync, readFileSync } from 'fs'

const DEFAULT_URL = 'https://xkkwpjiabvlokrtisdmc.supabase.co'

const CF_SETUP_MSG =
  'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Cloudflare Pages → time-5t3 → Settings → Environment variables (Production), then redeploy. See docs/DEPLOY.md.'

function readBuildFile() {
  const path = 'config/supabase.build.json'
  if (!existsSync(path)) return null
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return null
  }
}

/** @returns {{ url: string, anonKey: string, setupError: string | null }} */
export function resolveSupabaseEnv() {
  const file = readBuildFile()
  const url = (
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    file?.supabaseUrl ||
    DEFAULT_URL
  ).trim()

  const anonKey = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    file?.anonKey ||
    ''
  ).trim()

  const setupError = anonKey ? null : CF_SETUP_MSG
  return { url, anonKey, setupError }
}
