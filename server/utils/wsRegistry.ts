import type { ServerMessage } from '#shared/types'

interface PeerMeta {
  code: string
  role: 'host' | 'player'
  playerId?: string
}

// crossws Peer type isn't imported directly to keep this dependency-light — treated as an opaque sender.
type Peer = { send: (data: string) => void }

const roomPeers = new Map<string, Set<Peer>>()
const peerMeta = new WeakMap<Peer, PeerMeta>()

export function registerPeer(code: string, peer: Peer) {
  if (!roomPeers.has(code)) roomPeers.set(code, new Set())
  roomPeers.get(code)!.add(peer)
}

export function unregisterPeer(code: string, peer: Peer) {
  roomPeers.get(code)?.delete(peer)
}

export function setPeerMeta(peer: Peer, meta: PeerMeta) {
  peerMeta.set(peer, meta)
}

export function getPeerMeta(peer: Peer): PeerMeta | undefined {
  return peerMeta.get(peer)
}

export function broadcast(code: string, message: ServerMessage) {
  const peers = roomPeers.get(code)
  if (!peers) return
  const payload = JSON.stringify(message)
  for (const peer of peers) peer.send(payload)
}
