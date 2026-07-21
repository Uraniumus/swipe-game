import type { ClientMessage, PublicRoomDTO, ServerMessage, SwipeDirection } from '#shared/types'

interface Reaction {
  id: string
  direction: SwipeDirection
}

export function useRoomSocket() {
  const room = ref<PublicRoomDTO | null>(null)
  const playerId = ref<string | null>(null)
  const reactions = ref<Reaction[]>([])
  const connected = ref(false)
  const errorMessage = ref<string | null>(null)

  let socket: WebSocket | null = null

  function send(message: ClientMessage) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
  }

  function connect(code: string, role: 'host' | 'player', name?: string) {
    socket?.close()
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
    socket = new WebSocket(`${protocol}://${location.host}/ws`)

    socket.addEventListener('open', () => {
      connected.value = true
      const storedId = role === 'player' ? sessionStorage.getItem(`playerId:${code}`) : undefined
      send({ type: 'join', code, role, name, playerId: storedId ?? undefined })
    })

    socket.addEventListener('message', (event) => {
      const data: ServerMessage = JSON.parse(event.data)
      if (data.type === 'joined') {
        if (data.playerId) {
          playerId.value = data.playerId
          if (role === 'player') sessionStorage.setItem(`playerId:${code}`, data.playerId)
        }
        room.value = data.room
      } else if (data.type === 'room:update') {
        room.value = data.room
      } else if (data.type === 'reaction') {
        const id = crypto.randomUUID()
        reactions.value = [...reactions.value, { id, direction: data.direction }]
        setTimeout(() => {
          reactions.value = reactions.value.filter((r) => r.id !== id)
        }, 2600)
      } else if (data.type === 'error') {
        errorMessage.value = data.message
      }
    })

    socket.addEventListener('close', () => {
      connected.value = false
    })
  }

  function swipe(personId: string, direction: SwipeDirection) {
    send({ type: 'swipe', personId, direction })
  }

  function rename(name: string) {
    send({ type: 'rename', name })
  }

  onBeforeUnmount(() => socket?.close())

  return { room, playerId, reactions, connected, errorMessage, connect, swipe, rename }
}
