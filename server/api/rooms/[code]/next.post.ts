import { getRoom, nextPhoto } from '../../../utils/roomStore'
import { broadcastRoomUpdate } from '../../../utils/notify'

export default defineEventHandler((event) => {
  const code = getRouterParam(event, 'code')!
  const room = getRoom(code)
  if (!room) throw createError({ statusCode: 404, message: 'Комната не найдена' })

  nextPhoto(code)
  broadcastRoomUpdate(code)
  return { ok: true }
})
