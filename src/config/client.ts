/**
 * Couche client : tout ce que chaque établissement peut personnaliser.
 * Plus tard, ces valeurs viendront de Supabase (table des clients),
 * selon le sous-domaine [client].lms.kayddo.com.
 */
export type ClientConfig = {
  slug: string
  name: string
  shortName: string
  accent: string
  logoUrl?: string
  campusPhotoUrl?: string
  campuses: string[]
  academicYears: string[]
  currentYear: string
}

export const client: ClientConfig = {
  slug: 'emd',
  name: 'École de Management de Djibouti',
  shortName: 'EMD',
  accent: '#14A37F',
  campuses: ['Campus principal'],
  academicYears: ['2026-2027', '2025-2026'],
  currentYear: '2026-2027',
}

export const accentOptions = ['#14A37F', '#2F7DF6', '#E0912A', '#7A5AF8']
