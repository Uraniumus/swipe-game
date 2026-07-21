import { toPublicRoom } from './roomStore'
import { broadcast } from './wsRegistry'

export function broadcastRoomUpdate(code: string) {
  const room = toPublicRoom(code)
  if (room) broadcast(code, { type: 'room:update', room })
}
