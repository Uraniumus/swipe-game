import { createRoom } from '../utils/roomStore'

export default defineEventHandler(() => {
  const room = createRoom()
  return { code: room.code }
})
