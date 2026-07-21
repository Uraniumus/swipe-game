export type SwipeDirection = 'like' | 'dislike'
export type RoomStatus = 'lobby' | 'playing' | 'finished'

export interface PhotoDTO {
  id: string
  url: string
}

export interface CustomFieldDTO {
  id: string
  label: string
  value: string
}

export interface PersonDTO {
  id: string
  name: string
  age?: number
  location?: string
  education?: string
  description?: string
  customFields: CustomFieldDTO[]
  photos: PhotoDTO[]
}

export interface PlayerDTO {
  id: string
  name: string
  connected: boolean
}

export interface LeaderboardEntryDTO {
  personId: string
  name: string
  photoUrl?: string
  likes: number
  dislikes: number
}

// A "round" is one person's turn. If they have several photos, clients cycle
// through them locally as a slideshow (synced via roundStartedAt) — it's
// still a single card and a single vote, not one per photo.
export interface CurrentRoundDTO {
  personId: string
  index: number
  roundStartedAt: number
  photos: PhotoDTO[]
  person: Omit<PersonDTO, 'photos'>
}

export interface PublicRoomDTO {
  code: string
  status: RoomStatus
  people: PersonDTO[]
  totalRounds: number
  currentRound: CurrentRoundDTO | null
  votedCount: number
  totalPlayers: number
  players: PlayerDTO[]
  leaderboard: LeaderboardEntryDTO[] | null
}

export type ClientMessage =
  | { type: 'join'; code: string; role: 'host' | 'player'; name?: string; playerId?: string }
  | { type: 'swipe'; personId: string; direction: SwipeDirection }
  | { type: 'rename'; name: string }

export type ServerMessage =
  | { type: 'joined'; playerId: string; room: PublicRoomDTO }
  | { type: 'room:update'; room: PublicRoomDTO }
  | { type: 'reaction'; direction: SwipeDirection }
  | { type: 'error'; message: string }
