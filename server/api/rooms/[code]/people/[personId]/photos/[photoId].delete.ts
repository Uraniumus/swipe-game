import { getRoom, removePhoto } from '../../../../../../utils/roomStore'
import { deleteUpload } from '../../../../../../utils/uploads'
import { broadcastRoomUpdate } from '../../../../../../utils/notify'

export default defineEventHandler(async (event) => {
  const code = getRouterParam(event, 'code')!
  const personId = getRouterParam(event, 'personId')!
  const photoId = getRouterParam(event, 'photoId')!
  const room = getRoom(code)
  if (!room) throw createError({ statusCode: 404, message: 'Комната не найдена' })

  const { removedUrl } = removePhoto(code, personId, photoId)
  if (removedUrl) await deleteUpload(removedUrl)

  broadcastRoomUpdate(code)
  return { ok: true }
})
