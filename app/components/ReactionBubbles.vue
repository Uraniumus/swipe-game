<script setup lang="ts">
import type { SwipeDirection } from '#shared/types'

defineProps<{
  reactions: { id: string; direction: SwipeDirection }[]
}>()

function leftFor(id: string) {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 100
  return 8 + (h % 76)
}
</script>

<template>
  <div class="bubbles">
    <div v-for="r in reactions" :key="r.id" class="bubble" :class="r.direction" :style="{ left: leftFor(r.id) + '%' }">
      {{ r.direction === 'like' ? '❤️' : '💔' }}
    </div>
  </div>
</template>

<style scoped>
.bubbles {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.bubble {
  position: absolute;
  bottom: 8%;
  font-size: 30px;
  animation: rise 2.6s ease-in forwards;
  filter: drop-shadow(0 6px 14px #00000060);
}

@keyframes rise {
  0% { opacity: 0; transform: translateY(0) scale(.6); }
  12% { opacity: 1; transform: translateY(-10px) scale(1); }
  85% { opacity: 1; }
  100% { opacity: 0; transform: translateY(-140px) scale(.9); }
}
@media (prefers-reduced-motion: reduce) {
  .bubble { animation: none; opacity: .9; }
}
</style>
