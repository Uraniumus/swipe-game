<script setup lang="ts">
const route = useRoute()
const code = (route.params.code as string).toUpperCase()
const { t } = useT()

const { room, reactions, reconnecting, connect } = useRoomSocket()
onMounted(() => connect(code, 'host'))

const starting = ref(false)
const advancing = ref(false)
const restarting = ref(false)
const playLink = computed(() => `${useRequestURL().origin}/play/${code}`)
const settingsHref = computed(() => `/host/${code}/setup`)

const { copy } = useClipboard()
const linkCopied = ref(false)
let linkCopiedTimeout: ReturnType<typeof setTimeout> | undefined
async function copyPlayLink() {
  const ok = await copy(playLink.value)
  if (!ok) return
  linkCopied.value = true
  clearTimeout(linkCopiedTimeout)
  linkCopiedTimeout = setTimeout(() => {
    linkCopied.value = false
  }, 2000)
}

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

async function restartGame() {
  if (!confirm(t('common.confirmRestart'))) return
  restarting.value = true
  try {
    await $fetch(`/api/rooms/${code}/restart`, { method: 'POST' })
  } finally {
    restarting.value = false
  }
}
</script>

<template>
  <div class="page-shell">
    <div v-if="reconnecting" class="reconnect-banner">
      <span class="reconnect-dot"></span>{{ t('common.reconnecting') }}
    </div>

    <div v-if="!room" class="loading">{{ t('common.loading') }}</div>

    <div v-else-if="room.status === 'lobby'" class="lobby-wrap">
      <div class="page-head-row">
        <header class="page">
          <div class="eyebrow">{{ t('lobby.eyebrow') }}</div>
          <h1>{{ t('lobby.title') }}</h1>
          <p class="page-sub">{{ t('lobby.subtitle') }}</p>
        </header>
        <a :href="settingsHref" target="_blank" rel="noopener" class="settings-link">{{ t('lobby.settingsLink') }}</a>
      </div>
      <div class="lobby">
        <div class="lobby-code">
          <div class="lbl">{{ t('lobby.codeLabel') }}</div>
          <div class="code">{{ code }}</div>
          <button type="button" class="link" @click="copyPlayLink">{{ playLink }}</button>
          <div class="copy-note" :class="{ show: linkCopied }">{{ t('lobby.linkCopied') }}</div>
        </div>
        <QrCode :value="playLink" :size="112" />
        <div class="lobby-players">
          <div class="cnt">{{ t('lobby.joined', { count: room.players.length }) }}</div>
          <div class="chip-list">
            <div v-for="p in room.players" :key="p.id" class="chip"><span class="av"></span>{{ p.name }}</div>
            <div v-if="!room.players.length" class="hint">{{ t('lobby.noPlayersYet') }}</div>
          </div>
        </div>
      </div>
      <button class="btn primary" :disabled="!room.players.length || starting" @click="startGame">
        {{ starting ? t('lobby.starting') : t('lobby.startGame') }}
      </button>
    </div>

    <div v-else-if="room.status === 'playing' && room.currentRound" class="tv-wrap">
      <div class="tv-topbar">
        <div class="tv-round">{{ t('tv.room') }} · <b>{{ code }}</b></div>
        <div class="tv-counter">{{ t('tv.voted', { voted: room.votedCount, total: room.totalPlayers }) }}</div>
        <a :href="settingsHref" target="_blank" rel="noopener" class="settings-link tv-settings">{{ t('lobby.settingsLink') }}</a>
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
        <span class="rnd">{{ t('tv.cardProgress', { current: room.currentRound.index + 1, total: room.totalRounds }) }}</span>
        <button class="btn primary" :disabled="advancing" @click="nextRound">
          {{ room.currentRound.index + 1 >= room.totalRounds ? t('tv.showResults') : t('tv.nextButton') }}
        </button>
      </div>
    </div>

    <div v-else-if="room.status === 'finished'" class="results-wrap">
      <div class="page-head-row">
        <header class="page">
          <div class="eyebrow">{{ t('lobby.eyebrow') }}</div>
          <h1>{{ t('player.resultsTitle') }}</h1>
        </header>
        <a :href="settingsHref" target="_blank" rel="noopener" class="settings-link">{{ t('lobby.settingsLink') }}</a>
      </div>
      <ResultsBoard :entries="room.leaderboard ?? []" />
      <button class="btn primary restart-btn" :disabled="restarting" @click="restartGame">
        {{ restarting ? t('common.restarting') : t('common.restartGame') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.lobby-wrap, .tv-wrap, .results-wrap { display: flex; flex-direction: column; gap: 22px; }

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

.page-head-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.settings-link {
  flex: 0 0 auto;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--ink-dim);
  background: var(--bg-elev);
  border: 1px solid var(--stroke);
  padding: 8px 14px;
  border-radius: 100px;
  text-decoration: none;
  white-space: nowrap;
}
.tv-settings { padding: 7px 13px; }

.restart-btn { align-self: center; }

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
.lobby-code .link {
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--ink-faint);
  word-break: break-all;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  text-decoration: underline;
  text-decoration-color: transparent;
  transition: color .15s ease, text-decoration-color .15s ease;
}
.lobby-code .link:hover,
.lobby-code .link:focus-visible {
  color: var(--ink-dim);
  text-decoration-color: var(--ink-faint);
}
.copy-note {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--like);
  margin-top: 6px;
  min-height: 14px;
  opacity: 0;
  transition: opacity .2s ease;
}
.copy-note.show { opacity: 1; }
.lobby-players { flex: 1; min-width: 220px; }
.lobby-players .cnt { font-family: var(--font-mono); font-size: 12px; color: var(--ink-faint); margin-bottom: 10px; }
.hint { font-family: var(--font-mono); font-size: 12px; color: var(--ink-faint); }

.tv-topbar { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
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
