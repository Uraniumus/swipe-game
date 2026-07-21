import type { CustomFieldDTO } from '#shared/types'

// Parses the JSON-encoded customFields form field, keeping only rows where
// both the label and the value were actually filled in.
export function parseCustomFields(raw: string | undefined): CustomFieldDTO[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((f): f is { label?: unknown; value?: unknown } => !!f && typeof f === 'object')
      .map((f) => ({
        id: crypto.randomUUID(),
        label: String(f.label ?? '').trim(),
        value: String(f.value ?? '').trim(),
      }))
      .filter((f) => f.label && f.value)
  } catch {
    return []
  }
}
