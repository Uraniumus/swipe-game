import { getRoom, startRoom } from '../../../utils/roomStore'
import { broadcastRoomUpdate } from '../../../utils/notify'

export default defineEventHandler((event) => {
  const code = getRouterParam(event, 'code')!
  const room = getRoom(code)
  if (!room) throw createError({ statusCode: 404, message: 'Комната не найдена' })
  if (room.photos.size === 0) throw createError({ statusCode: 400, message: 'Добавь хотя бы одно фото' })

  startRoom(code)
  broadcastRoomUpdate(code)
  return { ok: true }
})
