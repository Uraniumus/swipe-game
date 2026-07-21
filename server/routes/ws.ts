import type { ClientMessage, ServerMessage } from '#shared/types'
import { addPlayer, castVote, disconnectPlayer, getRoom, reconnectPlayer, renamePlayer, toPublicRoom } from '../utils/roomStore'
import { broadcast, getPeerMeta, registerPeer, setPeerMeta, unregisterPeer } from '../utils/wsRegistry'

export default defineWebSocketHandler({
  message(peer, message) {
    let data: ClientMessage
    try {
      data = JSON.parse(message.text())
    } catch {
      return
    }

    if (data.type === 'join') {
      const room = getRoom(data.code)
      if (!room) {
        peer.send(JSON.stringify({ type: 'error', message: 'Комната не найдена' } satisfies ServerMessage))
        return
      }

      registerPeer(data.code, peer)

      let playerId: string | undefined
      if (data.role === 'player') {
        if (data.playerId && room.players.has(data.playerId)) {
          reconnectPlayer(data.code, data.playerId)
          playerId = data.playerId
        } else {
          playerId = addPlayer(data.code, (data.name || 'Игрок').slice(0, 40)).id
        }
      }

      setPeerMeta(peer, { code: data.code, role: data.role, playerId })

      const publicRoom = toPublicRoom(data.code)!
      peer.send(JSON.stringify({ type: 'joined', playerId: playerId ?? '', room: publicRoom } satisfies ServerMessage))
      broadcast(data.code, { type: 'room:update', room: publicRoom })
      return
    }

    if (data.type === 'swipe') {
      const meta = getPeerMeta(peer)
      if (!meta || meta.role !== 'player' || !meta.playerId) return
      const result = castVote(meta.code, meta.playerId, data.personId, data.direction)
      if (!result.ok) return
      broadcast(meta.code, { type: 'reaction', direction: data.direction })
      broadcast(meta.code, { type: 'room:update', room: toPublicRoom(meta.code)! })
      return
    }

    if (data.type === 'rename') {
      const meta = getPeerMeta(peer)
      if (!meta || meta.role !== 'player' || !meta.playerId) return
      const player = renamePlayer(meta.code, meta.playerId, data.name)
      if (!player) return
      broadcast(meta.code, { type: 'room:update', room: toPublicRoom(meta.code)! })
    }
  },

  close(peer) {
    const meta = getPeerMeta(peer)
    if (!meta) return
    unregisterPeer(meta.code, peer)
    if (meta.role === 'player' && meta.playerId) {
      disconnectPlayer(meta.code, meta.playerId)
      const publicRoom = toPublicRoom(meta.code)
      if (publicRoom) broadcast(meta.code, { type: 'room:update', room: publicRoom })
    }
  },
})
