import { addPhotoToPerson, getRoom, updatePerson } from '../../../../utils/roomStore'
import { saveUpload } from '../../../../utils/uploads'
import { broadcastRoomUpdate } from '../../../../utils/notify'
import { parseCustomFields } from '../../../../utils/customFields'

export default defineEventHandler(async (event) => {
  const code = getRouterParam(event, 'code')!
  const personId = getRouterParam(event, 'personId')!
  const room = getRoom(code)
  if (!room) throw createError({ statusCode: 404, message: 'Комната не найдена' })
  if (!room.people.has(personId)) throw createError({ statusCode: 404, message: 'Человек не найден' })

  const form = await readMultipartFormData(event)
  const fields: Record<string, string> = {}
  if (form) {
    for (const part of form) {
      if (part.name === 'photo' && part.filename) {
        const { id, url } = await saveUpload(code, part.data, part.filename)
        addPhotoToPerson(code, personId, id, url)
      } else if (part.name) {
        fields[part.name] = part.data.toString('utf-8')
      }
    }
  }

  // Only include keys that were actually submitted, so a photo-only PATCH
  // (no text fields) doesn't wipe out previously saved anketa data.
  const patch: Parameters<typeof updatePerson>[2] = {}
  if ('name' in fields) patch.name = fields.name.trim() || undefined
  if ('age' in fields) {
    const age = fields.age ? Number(fields.age) : undefined
    patch.age = age !== undefined && !Number.isNaN(age) ? age : undefined
  }
  if ('location' in fields) patch.location = fields.location
  if ('education' in fields) patch.education = fields.education
  if ('description' in fields) patch.description = fields.description
  if ('customFields' in fields) patch.customFields = parseCustomFields(fields.customFields)

  const person = updatePerson(code, personId, patch)

  broadcastRoomUpdate(code)
  return person
})
