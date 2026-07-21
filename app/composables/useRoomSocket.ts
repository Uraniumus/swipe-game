import type { ClientMessage, PublicRoomDTO, ServerMessage, SwipeDirection } from '#shared/types'

interface Reaction {
  id: string
  direction: SwipeDirection
}

interface ConnectArgs {
  code: string
  role: 'host' | 'player'
  name?: string
}

const MAX_RECONNECT_DELAY_MS = 8000

export function useRoomSocket() {
  const room = ref<PublicRoomDTO | null>(null)
  const playerId = ref<string | null>(null)
  const reactions = ref<Reaction[]>([])
  const connected = ref(false)
  // True once we've dropped a connection we're actively trying to restore —
  // lets the UI show "reconnecting" instead of silently going stale.
  const reconnecting = ref(false)
  const errorMessage = ref<string | null>(null)

  let socket: WebSocket | null = null
  let lastArgs: ConnectArgs | null = null
  let reconnectAttempt = 0
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  let destroyed = false

  function send(message: ClientMessage) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
  }

  function scheduleReconnect() {
    if (destroyed || !lastArgs) return
    reconnecting.value = true
    const delay = Math.min(1000 * 2 ** reconnectAttempt, MAX_RECONNECT_DELAY_MS)
    reconnectAttempt += 1
    clearTimeout(reconnectTimer)
    reconnectTimer = setTimeout(openSocket, delay)
  }

  function openSocket() {
    if (destroyed || !lastArgs) return
    const { code, role, name } = lastArgs
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
    const ws = new WebSocket(`${protocol}://${location.host}/ws`)
    socket = ws

    ws.addEventListener('open', () => {
      connected.value = true
      reconnecting.value = false
      reconnectAttempt = 0
      const storedId = role === 'player' ? sessionStorage.getItem(`playerId:${code}`) : undefined
      send({ type: 'join', code, role, name, playerId: storedId ?? undefined })
    })

    ws.addEventListener('message', (event) => {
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

    ws.addEventListener('close', (event) => {
      // A newer socket has already replaced this one (e.g. connect() was
      // called again) — this stale close shouldn't trigger its own retry.
      if (event.target !== socket) return
      connected.value = false
      if (destroyed) return
      scheduleReconnect()
    })
  }

  function connect(code: string, role: 'host' | 'player', name?: string) {
    lastArgs = { code, role, name }
    clearTimeout(reconnectTimer)
    reconnectAttempt = 0
    reconnecting.value = false
    socket?.close()
    openSocket()
  }

  function swipe(personId: string, direction: SwipeDirection) {
    send({ type: 'swipe', personId, direction })
  }

  function rename(name: string) {
    send({ type: 'rename', name })
  }

  onBeforeUnmount(() => {
    destroyed = true
    clearTimeout(reconnectTimer)
    socket?.close()
  })

  return { room, playerId, reactions, connected, reconnecting, errorMessage, connect, swipe, rename }
}
