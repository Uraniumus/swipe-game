import { getRoom, removePerson } from '../../../../utils/roomStore'
import { deleteUpload } from '../../../../utils/uploads'
import { broadcastRoomUpdate } from '../../../../utils/notify'

export default defineEventHandler(async (event) => {
  const code = getRouterParam(event, 'code')!
  const personId = getRouterParam(event, 'personId')!
  const room = getRoom(code)
  if (!room) throw createError({ statusCode: 404, message: 'Комната не найдена' })

  const { removedPhotoUrls } = removePerson(code, personId)
  await Promise.all(removedPhotoUrls.map((url) => deleteUpload(url)))

  broadcastRoomUpdate(code)
  return { ok: true }
})
