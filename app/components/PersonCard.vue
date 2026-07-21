<script setup lang="ts">
import type { PersonDTO, PhotoDTO } from '#shared/types'

const props = defineProps<{
  person: Omit<PersonDTO, 'photos'>
  photos: PhotoDTO[]
  // Shared timestamp (ms) all clients cycle photos from, so the slideshow
  // stays roughly in sync across the host screen and every player's phone.
  roundStartedAt?: number
  layout?: 'side' | 'stack'
}>()

const SLIDE_MS = 5000

const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  timer = setInterval(() => {
    now.value = Date.now()
  }, 250)
})
onBeforeUnmount(() => clearInterval(timer))

const activeIndex = computed(() => {
  if (props.photos.length <= 1 || !props.roundStartedAt) return 0
  const elapsed = Math.max(0, now.value - props.roundStartedAt)
  return Math.floor(elapsed / SLIDE_MS) % props.photos.length
})
const activePhoto = computed(() => props.photos[activeIndex.value])
</script>

<template>
  <div class="person-card" :class="layout === 'stack' ? 'stack' : 'side'">
    <div class="pc-media">
      <transition name="pc-fade">
        <img v-if="activePhoto" :key="activePhoto.id" :src="activePhoto.url" :alt="person.name" />
      </transition>
      <div v-if="photos.length > 1" class="pc-dots">
        <span v-for="(p, i) in photos" :key="p.id" :class="{ on: i === activeIndex }"></span>
      </div>
      <slot name="media-overlay" />
    </div>
    <div class="pc-info">
      <div>
        <div class="pc-name">{{ person.name }}<span v-if="person.age" class="pc-age">{{ person.age }}</span></div>
        <div v-if="person.location" class="pc-loc">{{ person.location }}</div>
      </div>
      <p v-if="person.description" class="pc-desc">{{ person.description }}</p>
      <div v-if="person.lookingFor || person.funFact || person.joke" class="pc-extra">
        <div v-if="person.lookingFor" class="pc-block"><div class="pc-label">Ищу</div><div class="pc-text">{{ person.lookingFor }}</div></div>
        <div v-if="person.funFact" class="pc-block"><div class="pc-label">Факт обо мне</div><div class="pc-text">{{ person.funFact }}</div></div>
        <div v-if="person.joke" class="pc-block"><div class="pc-label">Анекдот</div><div class="pc-text">{{ person.joke }}</div></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.person-card {
  display: flex;
  background: var(--bg-elev);
  border: 1px solid var(--stroke);
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 30px 60px -30px #000000a0;
}
.person-card.side { flex-direction: row; }
.person-card.stack { flex-direction: column; }

.pc-media {
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #6a3ea1 0%, #35234f 45%, #17253f 100%);
}
.side .pc-media { flex: 0 0 42%; }
.stack .pc-media { aspect-ratio: 3 / 4; }
.pc-media img {
  position: absolute;
  inset: 0;
  width: 100%; height: 100%;
  object-fit: cover;
  display: block;
}
.pc-fade-enter-active, .pc-fade-leave-active { transition: opacity .5s ease; }
.pc-fade-enter-from, .pc-fade-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .pc-fade-enter-active, .pc-fade-leave-active { transition: none; }
}

.pc-dots {
  position: absolute;
  top: 12px; left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 5px;
  z-index: 2;
}
.pc-dots span {
  width: 6px; height: 6px;
  border-radius: 50%;
  background: #ffffff4a;
}
.pc-dots span.on { background: #fff; box-shadow: 0 0 8px #ffffffa0; }

.pc-info {
  flex: 1;
  min-width: 0;
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}
.pc-name { font-family: var(--font-display); font-weight: 800; font-size: 22px; color: var(--ink); }
.pc-name .pc-age { font-family: var(--font-body); font-weight: 400; font-size: 15px; color: var(--ink-dim); margin-left: 8px; }
.pc-loc { font-family: var(--font-mono); font-size: 12px; color: var(--ink-faint); margin-top: 2px; }
.pc-desc { font-size: 13.5px; line-height: 1.6; color: var(--ink-dim); margin: 0; }
.pc-extra { display: flex; flex-direction: column; gap: 10px; padding-top: 6px; border-top: 1px solid var(--stroke); }
.pc-block .pc-label {
  font-family: var(--font-mono);
  font-size: 10.5px;
  letter-spacing: .08em;
  text-transform: uppercase;
  color: var(--ink-faint);
  margin-bottom: 3px;
}
.pc-block .pc-text { font-size: 13px; line-height: 1.55; color: var(--ink); }

@media (max-width: 640px) {
  .person-card.side { flex-direction: column; }
  .side .pc-media { flex: none; aspect-ratio: 3 / 4; }
}
</style>
