import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Client Supabase du navigateur. Il n'utilise que la clé publiable :
 * l'isolation entre clients est faite par la base (RLS), jamais par l'écran.
 * Aucune clé secrète ne doit apparaître ici ni dans le dépôt.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null

/** Faux tant que les variables d'environnement ne sont pas renseignées (mode démonstration). */
export const isSupabaseConfigured = supabase !== null
