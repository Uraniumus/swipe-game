<script setup lang="ts">
const route = useRoute()
const code = (route.params.code as string).toUpperCase()

const { room, reactions, connect } = useRoomSocket()
onMounted(() => connect(code, 'host'))

const starting = ref(false)
const advancing = ref(false)
const playLink = computed(() => `${useRequestURL().origin}/play/${code}`)

async function startGame() {
  starting.value = true
  try {
    await $fetch(`/api/rooms/${code}/start`, { method: 'POST' })
  } finally {
    starting.value = false
  }
}

async function nextRound() {
  advancing.value = true
  try {
    await $fetch(`/api/rooms/${code}/next`, { method: 'POST' })
  } finally {
    advancing.value = false
  }
}
</script>

<template>
  <div class="page-shell">
    <div v-if="!room" class="loading">Загружаю комнату…</div>

    <div v-else-if="room.status === 'lobby'" class="lobby-wrap">
      <header class="page">
        <div class="eyebrow">свайп-вечеринка · ведущая</div>
        <h1>Лобби</h1>
        <p class="page-sub">Покажи код или ссылку друзьям, чтобы они подключились с телефонов.</p>
      </header>
      <div class="lobby">
        <div class="lobby-code">
          <div class="lbl">Код комнаты</div>
          <div class="code">{{ code }}</div>
          <div class="link">{{ playLink }}</div>
        </div>
        <div class="lobby-players">
          <div class="cnt">Подключились: {{ room.players.length }}</div>
          <div class="chip-list">
            <div v-for="p in room.players" :key="p.id" class="chip"><span class="av"></span>{{ p.name }}</div>
            <div v-if="!room.players.length" class="hint">пока никто не зашёл</div>
          </div>
        </div>
      </div>
      <button class="btn primary" :disabled="!room.players.length || starting" @click="startGame">
        {{ starting ? 'Запускаю…' : 'Начать игру' }}
      </button>
    </div>

    <div v-else-if="room.status === 'playing' && room.currentRound" class="tv-wrap">
      <div class="tv-topbar">
        <div class="tv-round">КОМНАТА · <b>{{ code }}</b></div>
        <div class="tv-counter">{{ room.votedCount }} / {{ room.totalPlayers }} проголосовали</div>
      </div>
      <div class="tv-progress">
        <i
          v-for="i in room.totalRounds"
          :key="i"
          :class="{ done: i - 1 < room.currentRound.index, now: i - 1 === room.currentRound.index }"
        ></i>
      </div>
      <PersonCard
        :person="room.currentRound.person"
        :photos="room.currentRound.photos"
        :round-started-at="room.currentRound.roundStartedAt"
        layout="side"
      >
        <template #media-overlay>
          <ReactionBubbles :reactions="reactions" />
        </template>
      </PersonCard>
      <div class="tv-foot">
        <span class="rnd">Карточка {{ room.currentRound.index + 1 }} из {{ room.totalRounds }}</span>
        <button class="btn primary" :disabled="advancing" @click="nextRound">
          {{ room.currentRound.index + 1 >= room.totalRounds ? 'Показать итоги' : 'Дальше →' }}
        </button>
      </div>
    </div>

    <div v-else-if="room.status === 'finished'" class="results-wrap">
      <header class="page">
        <div class="eyebrow">свайп-вечеринка · ведущая</div>
        <h1>Итоги вечера</h1>
      </header>
      <ResultsBoard :entries="room.leaderboard ?? []" />
    </div>
  </div>
</template>

<style scoped>
.lobby-wrap, .tv-wrap, .results-wrap { display: flex; flex-direction: column; gap: 22px; }

.lobby {
  background: var(--bg-elev);
  border: 1px solid var(--stroke);
  border-radius: 22px;
  padding: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  flex-wrap: wrap;
}
.lobby-code { text-align: center; }
.lobby-code .lbl { font-family: var(--font-mono); font-size: 12px; letter-spacing: .12em; color: var(--ink-dim); text-transform: uppercase; }
.lobby-code .code {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 56px;
  letter-spacing: .1em;
  margin: 6px 0 4px;
  background: linear-gradient(100deg, #fff 30%, #ffd9ec 75%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.lobby-code .link { font-family: var(--font-mono); font-size: 12.5px; color: var(--ink-faint); word-break: break-all; }
.lobby-players { flex: 1; min-width: 220px; }
.lobby-players .cnt { font-family: var(--font-mono); font-size: 12px; color: var(--ink-faint); margin-bottom: 10px; }
.hint { font-family: var(--font-mono); font-size: 12px; color: var(--ink-faint); }

.tv-topbar { display: flex; justify-content: space-between; }
.tv-round, .tv-counter {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--ink-dim);
  background: var(--bg-elev);
  border: 1px solid var(--stroke);
  padding: 7px 13px;
  border-radius: 100px;
}
.tv-progress { display: flex; gap: 4px; }
.tv-progress i { flex: 1; height: 3px; border-radius: 3px; background: var(--stroke); }
.tv-progress i.done { background: var(--ink-faint); }
.tv-progress i.now { background: var(--like); }

.person-card { min-height: 60vh; }

.tv-foot { display: flex; justify-content: space-between; align-items: center; }
.tv-foot .rnd { font-family: var(--font-mono); font-size: 12.5px; color: var(--ink-faint); }
</style>
