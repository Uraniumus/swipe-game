<script setup lang="ts">
const route = useRoute()
const code = (route.params.code as string).toUpperCase()

const name = ref('')
const started = ref(false)

const { room, playerId, connect, swipe } = useRoomSocket()

const myVotes = ref<Record<string, 'like' | 'dislike'>>({})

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
    <div v-if="!started" class="join-screen">
      <div class="brand-mark">💘<br>Свайп-вечеринка<small>подключение к комнате</small></div>
      <div class="field"><label>Код комнаты</label><div class="input code">{{ code }}</div></div>
      <div class="field">
        <label>Твоё имя</label>
        <input class="input" v-model="name" placeholder="Соня" maxlength="40" @keyup.enter="join" />
      </div>
      <button class="btn primary join-btn" @click="join">Войти →</button>
    </div>

    <div v-else-if="!room" class="loading">Подключаюсь…</div>

    <div v-else-if="room.status === 'lobby'" class="wait-screen">
      <div class="pulse-dot"></div>
      <div class="msg">Ты в комнате {{ code }}</div>
      <div class="sub">ждём, пока ведущая начнёт игру</div>
      <div class="chip-list center">
        <div v-for="p in room.players" :key="p.id" class="chip" :class="{ me: p.id === playerId }">
          {{ p.name }}{{ p.id === playerId ? ' (ты)' : '' }}
        </div>
      </div>
    </div>

    <div v-else-if="room.status === 'playing' && room.currentRound" class="swipe-screen">
      <div class="rnd">Карточка {{ room.currentRound.index + 1 }} из {{ room.totalRounds }}</div>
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
        <div class="hint">← влево / вправо →</div>
        <button class="fab like" :disabled="hasVotedCurrent" @click="completeSwipe('like')">❤</button>
      </div>
      <div v-if="hasVotedCurrent" class="voted-note">
        Твой голос: {{ myVotes[room.currentRound.personId] === 'like' ? '❤️ лайк' : '💔 дизлайк' }} — ждём остальных
      </div>
    </div>

    <div v-else-if="room.status === 'finished'" class="results-wrap">
      <h1>Итоги вечера</h1>
      <ResultsBoard :entries="room.leaderboard ?? []" />
    </div>
  </div>
</template>

<style scoped>
.narrow { max-width: 460px; }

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
