<script setup lang="ts">
const route = useRoute()
const code = (route.params.code as string).toUpperCase()
const { t } = useT()

const name = ref('')
const started = ref(false)

const { room, playerId, reconnecting, connect, swipe, rename } = useRoomSocket()

const myVotes = ref<Record<string, 'like' | 'dislike'>>({})

const myName = computed(() => room.value?.players.find((p) => p.id === playerId.value)?.name ?? name.value)
const renaming = ref(false)
const renameValue = ref('')
function startRename() {
  renameValue.value = myName.value
  renaming.value = true
}
function cancelRename() {
  renaming.value = false
}
function confirmRename() {
  const trimmed = renameValue.value.trim()
  if (!trimmed) return
  rename(trimmed)
  name.value = trimmed
  renaming.value = false
}

onMounted(() => {
  const storedId = sessionStorage.getItem(`playerId:${code}`)
  if (storedId) {
    connect(code, 'player')
    started.value = true
  }
})

function join() {
  if (!name.value.trim()) return
  connect(code, 'player', name.value.trim())
  started.value = true
}

const hasVotedCurrent = computed(() => {
  const personId = room.value?.currentRound?.personId
  return !!(personId && myVotes.value[personId])
})

function vote(direction: 'like' | 'dislike') {
  const round = room.value?.currentRound
  if (!round || myVotes.value[round.personId]) return
  myVotes.value[round.personId] = direction
  swipe(round.personId, direction)
}

// --- drag-to-swipe -------------------------------------------------------
const dragX = ref(0)
const dragging = ref(false)
let startX = 0
let activePointerId: number | null = null

const DRAG_THRESHOLD = 100
const FLING_DISTANCE = 900

const cardStyle = computed(() => ({
  touchAction: 'none' as const,
  userSelect: 'none' as const,
  transform: `translateX(${dragX.value}px) rotate(${dragX.value / 18}deg)`,
  transition: dragging.value ? 'none' : 'transform .35s cubic-bezier(.2,.8,.2,1)',
}))
const likeOpacity = computed(() => Math.min(1, Math.max(0, dragX.value) / DRAG_THRESHOLD))
const nopeOpacity = computed(() => Math.min(1, Math.max(0, -dragX.value) / DRAG_THRESHOLD))

function completeSwipe(direction: 'like' | 'dislike') {
  if (hasVotedCurrent.value) return
  dragging.value = false
  dragX.value = direction === 'like' ? FLING_DISTANCE : -FLING_DISTANCE
  vote(direction)
}

function onPointerDown(e: PointerEvent) {
  if (hasVotedCurrent.value) return
  dragging.value = true
  startX = e.clientX
  activePointerId = e.pointerId
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function onPointerMove(e: PointerEvent) {
  if (!dragging.value || e.pointerId !== activePointerId) return
  dragX.value = e.clientX - startX
}
function onPointerUp(e: PointerEvent) {
  if (!dragging.value || e.pointerId !== activePointerId) return
  dragging.value = false
  activePointerId = null
  if (Math.abs(dragX.value) > DRAG_THRESHOLD) {
    completeSwipe(dragX.value > 0 ? 'like' : 'dislike')
  } else {
    dragX.value = 0
  }
}

watch(
  () => room.value?.currentRound?.personId,
  () => {
    dragX.value = 0
    dragging.value = false
  },
)
</script>

<template>
  <div class="page-shell narrow">
    <div v-if="reconnecting" class="reconnect-banner">
      <span class="reconnect-dot"></span>{{ t('common.reconnecting') }}
    </div>

    <div v-if="!started" class="join-screen">
      <div class="brand-mark">💘<br>{{ t('player.brand') }}<small>{{ t('player.brandSub') }}</small></div>
      <div class="field"><label>{{ t('player.roomCode') }}</label><div class="input code">{{ code }}</div></div>
      <div class="field">
        <label>{{ t('player.yourName') }}</label>
        <input class="input" v-model="name" :placeholder="t('player.namePlaceholder')" maxlength="40" @keyup.enter="join" />
      </div>
      <button class="btn primary join-btn" @click="join">{{ t('player.joinButton') }}</button>
    </div>

    <div v-else-if="!room" class="loading">{{ t('player.connecting') }}</div>

    <div v-else-if="room.status === 'lobby'" class="wait-screen">
      <div class="pulse-dot"></div>
      <div class="msg">{{ t('player.waitingTitle', { code }) }}</div>
      <div class="sub">{{ t('player.waitingSub') }}</div>

      <div v-if="!renaming" class="my-name-row">
        <span class="my-name">{{ myName }}</span>
        <button type="button" class="rename-btn" :title="t('player.renameTitle')" @click="startRename">✎</button>
      </div>
      <div v-else class="rename-row">
        <input
          class="input"
          v-model="renameValue"
          :placeholder="t('player.renamePlaceholder')"
          maxlength="40"
          autofocus
          @keyup.enter="confirmRename"
          @keyup.escape="cancelRename"
        />
        <button type="button" class="btn primary small" @click="confirmRename">{{ t('common.save') }}</button>
        <button type="button" class="btn subtle small" @click="cancelRename">{{ t('common.cancel') }}</button>
      </div>

      <div class="chip-list center">
        <div v-for="p in room.players" :key="p.id" class="chip" :class="{ me: p.id === playerId }">
          {{ p.name }}{{ p.id === playerId ? ' ' + t('player.you') : '' }}
        </div>
      </div>
    </div>

    <div v-else-if="room.status === 'playing' && room.currentRound" class="swipe-screen">
      <div class="rnd">{{ t('player.cardProgress', { current: room.currentRound.index + 1, total: room.totalRounds }) }}</div>
      <PersonCard
        :person="room.currentRound.person"
        :photos="room.currentRound.photos"
        :round-started-at="room.currentRound.roundStartedAt"
        layout="stack"
        class="swipe-card"
        :class="{ voted: hasVotedCurrent }"
        :style="cardStyle"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <template #media-overlay>
          <div class="drag-stamp like" :style="{ opacity: likeOpacity }">❤️</div>
          <div class="drag-stamp nope" :style="{ opacity: nopeOpacity }">✕</div>
        </template>
      </PersonCard>
      <div class="actions">
        <button class="fab dislike" :disabled="hasVotedCurrent" @click="completeSwipe('dislike')">✕</button>
        <div class="hint">{{ t('player.swipeHint') }}</div>
        <button class="fab like" :disabled="hasVotedCurrent" @click="completeSwipe('like')">❤</button>
      </div>
      <div v-if="hasVotedCurrent" class="voted-note">
        {{ myVotes[room.currentRound.personId] === 'like' ? t('player.votedLike') : t('player.votedDislike') }}
        {{ t('player.votedWaiting') }}
      </div>
    </div>

    <div v-else-if="room.status === 'finished'" class="results-wrap">
      <h1>{{ t('player.resultsTitle') }}</h1>
      <ResultsBoard :entries="room.leaderboard ?? []" />
    </div>
  </div>
</template>

<style scoped>
.narrow { max-width: 460px; }

.reconnect-banner {
  position: fixed;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 90;
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--gold);
  background: #1a1528;
  border: 1px solid #ffcf5c33;
  padding: 8px 14px;
  border-radius: 100px;
  box-shadow: 0 10px 24px -12px #00000090;
}
.reconnect-dot {
  width: 7px; height: 7px;
  border-radius: 50%;
  background: var(--gold);
  animation: reconnect-pulse 1.2s ease-in-out infinite;
}
@keyframes reconnect-pulse { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .reconnect-dot { animation: none; } }

.join-screen, .wait-screen {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-top: 10vh;
}
.brand-mark {
  text-align: center;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 22px;
  margin-bottom: 4px;
}
.brand-mark small {
  display: block;
  font-family: var(--font-mono);
  font-weight: 400;
  font-size: 11px;
  color: var(--ink-faint);
  letter-spacing: .1em;
  margin-top: 6px;
}
.join-btn { width: 100%; padding: 14px; font-size: 13.5px; }

.wait-screen { text-align: center; align-items: center; }
.pulse-dot {
  width: 10px; height: 10px;
  border-radius: 50%;
  background: var(--like);
  animation: pulse 1.6s ease-in-out infinite;
  box-shadow: 0 0 16px var(--like-glow);
}
@keyframes pulse { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .pulse-dot { animation: none; } }
.wait-screen .msg { font-family: var(--font-display); font-weight: 800; font-size: 18px; }
.wait-screen .sub { font-family: var(--font-mono); font-size: 12px; color: var(--ink-faint); margin-top: -12px; }
.chip-list.center { justify-content: center; }

.my-name-row { display: flex; align-items: center; gap: 8px; }
.my-name { font-family: var(--font-display); font-weight: 700; font-size: 15px; }
.rename-btn {
  width: 24px; height: 24px;
  border-radius: 8px;
  background: #ffffff0f;
  border: 1px solid var(--stroke);
  color: var(--ink-faint);
  font-size: 11px;
  display: grid;
  place-items: center;
}
.rename-row { display: flex; align-items: center; gap: 8px; width: 100%; max-width: 320px; }
.rename-row .input { flex: 1; }
.btn.small { padding: 8px 12px; font-size: 11.5px; flex: 0 0 auto; }

.swipe-screen { display: flex; flex-direction: column; gap: 14px; }
.swipe-screen .rnd { font-family: var(--font-mono); font-size: 11px; color: var(--ink-faint); text-align: center; letter-spacing: .06em; }

.swipe-card { cursor: grab; will-change: transform; }
.swipe-card.voted { opacity: .55; pointer-events: none; }

.drag-stamp {
  position: absolute;
  top: 18px;
  font-size: 46px;
  filter: drop-shadow(0 8px 18px #00000060);
  pointer-events: none;
  z-index: 3;
}
.drag-stamp.like { left: 18px; }
.drag-stamp.nope { right: 18px; }

.actions { display: flex; align-items: center; justify-content: space-between; padding: 4px 8px; }
.fab {
  width: 58px; height: 58px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 24px;
  border: none;
}
.fab:disabled { opacity: .4; }
.fab.dislike { background: linear-gradient(135deg, #4fd2e8, #2ea8bd); box-shadow: 0 10px 24px -8px var(--dislike-glow); }
.fab.like { background: linear-gradient(135deg, #ff5d8f, #d43e6f); box-shadow: 0 10px 24px -8px var(--like-glow); }
.actions .hint { font-family: var(--font-mono); font-size: 10.5px; color: var(--ink-faint); text-align: center; }

.voted-note {
  text-align: center;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--ink-dim);
}

.results-wrap h1 { text-align: center; }
</style>
