import { addPerson, getRoom } from '../../../utils/roomStore'
import { saveUpload } from '../../../utils/uploads'
import { broadcastRoomUpdate } from '../../../utils/notify'
import { parseCustomFields } from '../../../utils/customFields'

export default defineEventHandler(async (event) => {
  const code = getRouterParam(event, 'code')!
  const room = getRoom(code)
  if (!room) throw createError({ statusCode: 404, message: 'Комната не найдена' })

  const form = await readMultipartFormData(event)
  if (!form) throw createError({ statusCode: 400, message: 'Пустой запрос' })

  const fields: Record<string, string> = {}
  const photos: { id: string; url: string }[] = []
  for (const part of form) {
    if (part.name === 'photo' && part.filename) {
      photos.push(await saveUpload(code, part.data, part.filename))
    } else if (part.name) {
      fields[part.name] = part.data.toString('utf-8')
    }
  }

  const name = fields.name?.trim()
  if (!name) throw createError({ statusCode: 400, message: 'Укажи имя' })

  const age = fields.age ? Number(fields.age) : undefined

  const person = addPerson(
    code,
    {
      name,
      age: age && !Number.isNaN(age) ? age : undefined,
      location: fields.location || undefined,
      education: fields.education || undefined,
      description: fields.description || undefined,
      customFields: parseCustomFields(fields.customFields),
    },
    photos,
  )

  broadcastRoomUpdate(code)
  return person
})
