import JSZip from 'jszip'
import { addPerson, getRoom } from '../../../utils/roomStore'
import { saveUpload } from '../../../utils/uploads'
import { parseCustomFields } from '../../../utils/customFields'
import { broadcastRoomUpdate } from '../../../utils/notify'

const FORMAT = 'swipe-party-export'

interface ManifestPersonEntry {
  name?: unknown
  age?: unknown
  location?: unknown
  education?: unknown
  description?: unknown
  customFields?: unknown
  photos?: unknown
}

export default defineEventHandler(async (event) => {
  const code = getRouterParam(event, 'code')!
  const room = getRoom(code)
  if (!room) throw createError({ statusCode: 404, message: 'Комната не найдена' })

  const form = await readMultipartFormData(event)
  const filePart = form?.find((p) => p.name === 'file' && p.filename)
  if (!filePart) throw createError({ statusCode: 400, message: 'Прикрепи файл экспорта (.zip)' })

  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(filePart.data)
  } catch {
    throw createError({ statusCode: 400, message: 'Не удалось прочитать архив — это точно .zip?' })
  }

  const manifestEntry = zip.file('manifest.json')
  if (!manifestEntry) throw createError({ statusCode: 400, message: 'В архиве нет manifest.json' })

  let manifest: { format?: unknown; people?: unknown }
  try {
    manifest = JSON.parse(await manifestEntry.async('string'))
  } catch {
    throw createError({ statusCode: 400, message: 'Повреждённый manifest.json' })
  }

  if (manifest.format !== FORMAT || !Array.isArray(manifest.people)) {
    throw createError({ statusCode: 400, message: 'Это не похоже на экспорт свайп-вечеринки' })
  }

  let imported = 0
  for (const raw of manifest.people as ManifestPersonEntry[]) {
    const name = typeof raw.name === 'string' ? raw.name.trim() : ''
    if (!name) continue

    const photos: { id: string; url: string }[] = []
    if (Array.isArray(raw.photos)) {
      for (const path of raw.photos) {
        if (typeof path !== 'string') continue
        const photoEntry = zip.file(path)
        if (!photoEntry) continue
        const buffer = await photoEntry.async('nodebuffer')
        photos.push(await saveUpload(code, buffer, path))
      }
    }

    addPerson(
      code,
      {
        name,
        age: typeof raw.age === 'number' ? raw.age : undefined,
        location: typeof raw.location === 'string' ? raw.location : undefined,
        education: typeof raw.education === 'string' ? raw.education : undefined,
        description: typeof raw.description === 'string' ? raw.description : undefined,
        customFields: parseCustomFields(JSON.stringify(raw.customFields ?? [])),
      },
      photos,
    )
    imported += 1
  }

  broadcastRoomUpdate(code)
  return { imported }
})
