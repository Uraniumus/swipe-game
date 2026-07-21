<script setup lang="ts">
const { locale, setLocale } = useLocale()
</script>

<template>
  <div class="locale-switch">
    <button
      v-for="l in locales"
      :key="l.code"
      type="button"
      class="locale-btn"
      :class="{ active: locale === l.code }"
      @click="setLocale(l.code)"
    >
      {{ l.label }}
    </button>
  </div>
</template>

<style scoped>
.locale-switch {
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 100;
  display: flex;
  gap: 2px;
  background: var(--bg-elev);
  border: 1px solid var(--stroke);
  padding: 3px;
  border-radius: 100px;
  box-shadow: 0 10px 24px -12px #00000090;
}
.locale-btn {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: .03em;
  padding: 6px 11px;
  border-radius: 100px;
  border: none;
  background: transparent;
  color: var(--ink-faint);
}
.locale-btn.active {
  background: var(--bg-card);
  color: var(--ink);
  box-shadow: 0 0 0 1px var(--stroke);
}
</style>
