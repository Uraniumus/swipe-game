<script setup lang="ts">
import type { LeaderboardEntryDTO } from '#shared/types'

defineProps<{ entries: LeaderboardEntryDTO[] }>()
const { t } = useT()
</script>

<template>
  <div class="board">
    <div class="board-head">
      <h2>{{ t('results.title') }}</h2>
      <span>{{ t('results.entriesCount', { count: entries.length }) }}</span>
    </div>

    <div
      v-for="(e, i) in entries"
      :key="e.personId"
      class="row"
      :class="{ gold: i === 0, hate: i === entries.length - 1 && entries.length > 1 }"
    >
      <div class="rank">{{ i === 0 ? '👑' : i + 1 }}</div>
      <div class="avatar"><img v-if="e.photoUrl" :src="e.photoUrl" :alt="e.name" /></div>
      <div class="who">
        <div class="name">{{ e.name }}</div>
        <div class="tag" v-if="i === 0">{{ t('results.mostLiked') }}</div>
        <div class="tag" v-else-if="i === entries.length - 1 && entries.length > 1">{{ t('results.mostHated') }}</div>
      </div>
      <div class="tally">
        <div class="n like">❤ {{ e.likes }}</div>
        <div class="n dislike">💔 {{ e.dislikes }}</div>
      </div>
    </div>

    <p v-if="!entries.length" class="empty">{{ t('results.empty') }}</p>
  </div>
</template>

<style scoped>
.board {
  max-width: 640px;
  margin: 0 auto;
  background: var(--bg-elev);
  border: 1px solid var(--stroke);
  border-radius: 20px;
  padding: 30px 26px 20px;
}
.board-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 18px;
}
.board-head h2 { font-family: var(--font-display); font-size: 22px; margin: 0; }
.board-head span { font-family: var(--font-mono); font-size: 12px; color: var(--ink-faint); }

.row {
  display: grid;
  grid-template-columns: 28px 40px 1fr auto;
  align-items: center;
  gap: 14px;
  padding: 12px 4px;
  border-top: 1px solid var(--stroke);
}
.row:first-of-type { border-top: none; }
.rank { font-family: var(--font-mono); color: var(--ink-faint); font-size: 15px; }
.row.gold .rank { color: var(--gold); }

.avatar {
  width: 40px; height: 40px;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(135deg, #6a3ea1, #2c2350);
}
.avatar img { width: 100%; height: 100%; object-fit: cover; }

.who .name { font-weight: 600; font-size: 14.5px; }
.who .tag { font-family: var(--font-mono); font-size: 11px; color: var(--ink-faint); margin-top: 2px; }

.tally { display: flex; gap: 10px; align-items: center; font-variant-numeric: tabular-nums; }
.tally .n {
  font-family: var(--font-mono);
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 100px;
}
.tally .n.like { background: #ff5d8f1c; color: #ff8fb3; }
.tally .n.dislike { background: #4fd2e81c; color: #8fe8f5; }

.empty { color: var(--ink-faint); font-family: var(--font-mono); font-size: 13px; text-align: center; padding: 20px 0; }
</style>
