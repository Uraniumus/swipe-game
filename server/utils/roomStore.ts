import type {
  CurrentRoundDTO,
  CustomFieldDTO,
  LeaderboardEntryDTO,
  PersonDTO,
  PublicRoomDTO,
  RoomStatus,
  SwipeDirection,
} from '#shared/types'

interface PersonInternal {
  id: string
  name: string
  age?: number
  location?: string
  education?: string
  description?: string
  customFields: CustomFieldDTO[]
  photoIds: string[]
}

interface PhotoInternal {
  id: string
  personId: string
  url: string
}

interface PlayerInternal {
  id: string
  name: string
  connected: boolean
}

interface VoteInternal {
  personId: string
  playerId: string
  direction: SwipeDirection
}

interface RoomInternal {
  code: string
  status: RoomStatus
  people: Map<string, PersonInternal>
  photos: Map<string, PhotoInternal>
  roundOrder: string[] // person ids, one round per person with >=1 photo
  currentIndex: number
  roundStartedAt: number
  players: Map<string, PlayerInternal>
  votes: VoteInternal[]
}

interface PersonPatch {
  name?: string
  age?: number
  location?: string
  education?: string
  description?: string
  customFields?: CustomFieldDTO[]
}

const rooms = new Map<string, RoomInternal>()

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateCode(): string {
  let code: string
  do {
    code = Array.from({ length: 5 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join('')
  } while (rooms.has(code))
  return code
}

export function createRoom(): RoomInternal {
  const code = generateCode()
  const room: RoomInternal = {
    code,
    status: 'lobby',
    people: new Map(),
    photos: new Map(),
    roundOrder: [],
    currentIndex: 0,
    roundStartedAt: 0,
    players: new Map(),
    votes: [],
  }
  rooms.set(code, room)
  return room
}

export function getRoom(code: string): RoomInternal | undefined {
  return rooms.get(code.toUpperCase())
}

// Removes a person from the live round queue (used when they're deleted, or
// their last photo is removed, while a game is already in progress) and keeps
// currentIndex pointing at the right round afterwards.
function removeFromRoundOrder(room: RoomInternal, personId: string) {
  const idx = room.roundOrder.indexOf(personId)
  if (idx === -1) return
  room.roundOrder.splice(idx, 1)
  if (idx < room.currentIndex) {
    room.currentIndex -= 1
  } else if (idx === room.currentIndex) {
    // The round that was on screen just vanished — restart the slide timer
    // for whoever is now at this index, or finish the game if that was last.
    room.roundStartedAt = Date.now()
    if (room.status === 'playing' && room.currentIndex >= room.roundOrder.length) {
      room.status = 'finished'
    }
  }
}

export function addPerson(
  code: string,
  data: PersonPatch & { name: string },
  photos: { id: string; url: string }[],
): PersonInternal {
  const room = getRoom(code)
  if (!room) throw new Error('Room not found')
  const person: PersonInternal = {
    id: crypto.randomUUID(),
    name: data.name,
    age: data.age,
    location: data.location,
    education: data.education,
    description: data.description,
    customFields: data.customFields ?? [],
    photoIds: [],
  }
  room.people.set(person.id, person)
  for (const photo of photos) {
    room.photos.set(photo.id, { id: photo.id, personId: person.id, url: photo.url })
    person.photoIds.push(photo.id)
  }
  // Adding someone new mid-game queues them up right away instead of making
  // the host restart the round to include a latecomer.
  if (room.status === 'playing' && person.photoIds.length > 0) {
    room.roundOrder.push(person.id)
  }
  return person
}

export function addPhotoToPerson(code: string, personId: string, photoId: string, url: string) {
  const room = getRoom(code)
  const person = room?.people.get(personId)
  if (!room || !person) return
  const hadNoPhotosBefore = person.photoIds.length === 0
  room.photos.set(photoId, { id: photoId, personId, url })
  person.photoIds.push(photoId)
  if (room.status === 'playing' && hadNoPhotosBefore && !room.roundOrder.includes(personId)) {
    room.roundOrder.push(personId)
  }
}

export function updatePerson(code: string, personId: string, patch: PersonPatch): PersonInternal | undefined {
  const room = getRoom(code)
  const person = room?.people.get(personId)
  if (!person) return undefined
  if (patch.name) person.name = patch.name
  if ('age' in patch) person.age = patch.age
  if ('location' in patch) person.location = patch.location || undefined
  if ('education' in patch) person.education = patch.education || undefined
  if ('description' in patch) person.description = patch.description || undefined
  if ('customFields' in patch) person.customFields = patch.customFields ?? []
  return person
}

export function removePerson(code: string, personId: string): { removedPhotoUrls: string[] } {
  const room = getRoom(code)
  if (!room) return { removedPhotoUrls: [] }
  const person = room.people.get(personId)
  if (!person) return { removedPhotoUrls: [] }
  const removedPhotoUrls: string[] = []
  for (const photoId of person.photoIds) {
    const photo = room.photos.get(photoId)
    if (photo) removedPhotoUrls.push(photo.url)
    room.photos.delete(photoId)
  }
  room.people.delete(personId)
  removeFromRoundOrder(room, personId)
  return { removedPhotoUrls }
}

export function removePhoto(code: string, personId: string, photoId: string): { removedUrl?: string } {
  const room = getRoom(code)
  const person = room?.people.get(personId)
  const photo = room?.photos.get(photoId)
  if (!room || !person || !photo || photo.personId !== personId) return {}
  person.photoIds = person.photoIds.filter((id) => id !== photoId)
  room.photos.delete(photoId)
  if (person.photoIds.length === 0) removeFromRoundOrder(room, personId)
  return { removedUrl: photo.url }
}

export function addPlayer(code: string, name: string): PlayerInternal {
  const room = getRoom(code)
  if (!room) throw new Error('Room not found')
  const player: PlayerInternal = { id: crypto.randomUUID(), name, connected: true }
  room.players.set(player.id, player)
  return player
}

export function reconnectPlayer(code: string, playerId: string): PlayerInternal | undefined {
  const room = getRoom(code)
  const player = room?.players.get(playerId)
  if (player) player.connected = true
  return player
}

export function disconnectPlayer(code: string, playerId: string) {
  const room = getRoom(code)
  const player = room?.players.get(playerId)
  if (player) player.connected = false
}

export function renamePlayer(code: string, playerId: string, name: string): PlayerInternal | undefined {
  const room = getRoom(code)
  const player = room?.players.get(playerId)
  if (!player) return undefined
  const trimmed = name.trim().slice(0, 40)
  if (trimmed) player.name = trimmed
  return player
}

function peopleWithPhotos(room: RoomInternal): string[] {
  return Array.from(room.people.values())
    .filter((p) => p.photoIds.length > 0)
    .map((p) => p.id)
}

export function startRoom(code: string) {
  const room = getRoom(code)
  if (!room) return
  const order = peopleWithPhotos(room)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j]!, order[i]!]
  }
  room.roundOrder = order
  room.currentIndex = 0
  room.roundStartedAt = Date.now()
  room.status = order.length > 0 ? 'playing' : 'finished'
}

// Sends everyone back to the lobby under the same room code — people, photos
// and connected players are untouched, only the round/vote state resets so
// the host can start a fresh game (via startRoom) whenever they're ready.
export function restartRoom(code: string) {
  const room = getRoom(code)
  if (!room) return
  room.status = 'lobby'
  room.roundOrder = []
  room.currentIndex = 0
  room.roundStartedAt = 0
  room.votes = []
}

export function nextPhoto(code: string) {
  const room = getRoom(code)
  if (!room) return
  room.currentIndex += 1
  if (room.currentIndex >= room.roundOrder.length) {
    room.status = 'finished'
  } else {
    room.roundStartedAt = Date.now()
  }
}

export function castVote(
  code: string,
  playerId: string,
  personId: string,
  direction: SwipeDirection,
): { ok: boolean } {
  const room = getRoom(code)
  if (!room) return { ok: false }
  const player = room.players.get(playerId)
  if (!player) return { ok: false }
  const currentPersonId = room.roundOrder[room.currentIndex]
  if (room.status !== 'playing' || personId !== currentPersonId) return { ok: false }
  const already = room.votes.some((v) => v.personId === personId && v.playerId === playerId)
  if (already) return { ok: false }
  room.votes.push({ personId, playerId, direction })
  return { ok: true }
}

function computeLeaderboard(room: RoomInternal): LeaderboardEntryDTO[] {
  const tally = new Map<string, { likes: number; dislikes: number }>()
  for (const vote of room.votes) {
    const entry = tally.get(vote.personId) ?? { likes: 0, dislikes: 0 }
    if (vote.direction === 'like') entry.likes += 1
    else entry.dislikes += 1
    tally.set(vote.personId, entry)
  }
  const entries: LeaderboardEntryDTO[] = []
  for (const person of room.people.values()) {
    const t = tally.get(person.id) ?? { likes: 0, dislikes: 0 }
    const firstPhotoId = person.photoIds[0]
    entries.push({
      personId: person.id,
      name: person.name,
      photoUrl: firstPhotoId ? room.photos.get(firstPhotoId)?.url : undefined,
      likes: t.likes,
      dislikes: t.dislikes,
    })
  }
  entries.sort((a, b) => (b.likes - b.dislikes) - (a.likes - a.dislikes) || b.likes - a.likes)
  return entries
}

function personToDTO(person: PersonInternal, room: RoomInternal): PersonDTO {
  return {
    id: person.id,
    name: person.name,
    age: person.age,
    location: person.location,
    education: person.education,
    description: person.description,
    customFields: person.customFields,
    photos: person.photoIds.map((id) => {
      const photo = room.photos.get(id)!
      return { id: photo.id, url: photo.url }
    }),
  }
}

export function toPublicRoom(code: string): PublicRoomDTO | undefined {
  const room = getRoom(code)
  if (!room) return undefined

  const people = Array.from(room.people.values()).map((p) => personToDTO(p, room))
  const players = Array.from(room.players.values())
  const totalPlayers = players.filter((p) => p.connected).length

  let currentRound: CurrentRoundDTO | null = null
  let votedCount = 0
  if (room.status === 'playing' && room.currentIndex < room.roundOrder.length) {
    const personId = room.roundOrder[room.currentIndex]!
    const person = room.people.get(personId)!
    currentRound = {
      personId: person.id,
      index: room.currentIndex,
      roundStartedAt: room.roundStartedAt,
      photos: person.photoIds.map((id) => {
        const photo = room.photos.get(id)!
        return { id: photo.id, url: photo.url }
      }),
      person: {
        id: person.id,
        name: person.name,
        age: person.age,
        location: person.location,
        education: person.education,
        description: person.description,
        customFields: person.customFields,
      },
    }
    votedCount = room.votes.filter((v) => v.personId === personId).length
  }

  return {
    code: room.code,
    status: room.status,
    people,
    totalRounds: room.roundOrder.length || peopleWithPhotos(room).length,
    currentRound,
    votedCount,
    totalPlayers,
    players,
    leaderboard: room.status === 'finished' ? computeLeaderboard(room) : null,
  }
}
