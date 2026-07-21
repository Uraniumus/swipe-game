import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import JSZip from 'jszip'
import { getRoom, toPublicRoom } from '../../../utils/roomStore'
import { uploadsDir } from '../../../utils/uploads'

// Portable export format: a .zip with a JSON manifest plus the actual photo
// files embedded in it, so the archive is entirely self-contained — no
// absolute paths, no dependency on the machine it was created on.
const FORMAT = 'swipe-party-export'
const FORMAT_VERSION = 1

export default defineEventHandler(async (event) => {
  const code = getRouterParam(event, 'code')!
  const room = getRoom(code)
  if (!room) throw createError({ statusCode: 404, message: 'Комната не найдена' })

  const publicRoom = toPublicRoom(code)!
  const zip = new JSZip()
  const photosFolder = zip.folder('photos')!

  const peopleManifest = []
  for (const person of publicRoom.people) {
    const photoPaths: string[] = []
    for (const photo of person.photos) {
      const diskName = photo.url.split('/').pop()
      if (!diskName) continue
      try {
        const buffer = await readFile(join(uploadsDir(), code, diskName))
        photosFolder.file(diskName, buffer)
        photoPaths.push(`photos/${diskName}`)
      } catch {
        // Photo file missing on disk for some reason — skip it rather than
        // failing the whole export.
      }
    }
    peopleManifest.push({
      name: person.name,
      age: person.age,
      location: person.location,
      education: person.education,
      description: person.description,
      customFields: person.customFields.map((f) => ({ label: f.label, value: f.value })),
      photos: photoPaths,
    })
  }

  const manifest = {
    format: FORMAT,
    version: FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    people: peopleManifest,
  }
  zip.file('manifest.json', JSON.stringify(manifest, null, 2))

  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })

  setHeader(event, 'Content-Type', 'application/zip')
  setHeader(event, 'Content-Disposition', `attachment; filename="swipe-party-${code}.zip"`)
  return buffer
})
