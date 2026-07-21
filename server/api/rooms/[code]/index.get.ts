import { toPublicRoom } from '../../../utils/roomStore'

export default defineEventHandler((event) => {
  const code = getRouterParam(event, 'code')!
  const room = toPublicRoom(code)
  if (!room) throw createError({ statusCode: 404, message: 'Комната не найдена' })
  return room
})
