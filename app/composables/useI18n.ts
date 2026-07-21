import { en } from '~/i18n/en'
import { ru } from '~/i18n/ru'

export const dictionaries = { en, ru }
export type Locale = keyof typeof dictionaries
export const locales: { code: Locale; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'ru', label: 'RU' },
]

export function useLocale() {
  const locale = useCookie<Locale>('locale', {
    default: () => 'en',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  })
  function setLocale(next: Locale) {
    locale.value = next
  }
  return { locale, setLocale }
}

function resolve(dict: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[key]
    return undefined
  }, dict)
}

export function useT() {
  const { locale } = useLocale()

  function t(path: string, vars?: Record<string, string | number>): string {
    const dict = dictionaries[locale.value] ?? dictionaries.en
    let value = resolve(dict, path)
    if (typeof value !== 'string') value = resolve(dictionaries.en, path)
    if (typeof value !== 'string') return path

    if (!vars) return value
    return value.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match))
  }

  return { t, locale }
}
