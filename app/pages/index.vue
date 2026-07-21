<script setup lang="ts">
const { t } = useT()
const joinCode = ref('')

function goJoin() {
  const code = joinCode.value.trim().toUpperCase()
  if (code) navigateTo(`/play/${code}`)
}
</script>

<template>
  <div class="page-shell landing">
    <header class="page">
      <div class="eyebrow">{{ t('landing.eyebrow') }}</div>
      <h1>{{ t('landing.title') }}</h1>
      <p class="page-sub">{{ t('landing.subtitle') }}</p>
    </header>

    <div class="join-card">
      <div class="join-title">{{ t('landing.joinTitle') }}</div>
      <div class="join-sub">{{ t('landing.joinSub') }}</div>
      <div class="join-row">
        <input
          class="input code"
          v-model="joinCode"
          :placeholder="t('landing.joinPlaceholder')"
          maxlength="6"
          @keyup.enter="goJoin"
        />
        <button class="btn primary" @click="goJoin">{{ t('landing.joinCta') }}</button>
      </div>
    </div>

    <NuxtLink to="/host" class="create-link">
      <span class="create-title">{{ t('landing.createTitle') }}</span>
      <span class="create-sub">{{ t('landing.createSub') }}</span>
      <span class="create-cta">{{ t('landing.createCta') }}</span>
    </NuxtLink>
  </div>
</template>

<style scoped>
.landing { max-width: 560px; }

.join-card {
  background: var(--bg-elev);
  border: 1px solid var(--stroke);
  border-radius: 22px;
  padding: 30px 28px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  box-shadow: 0 30px 60px -30px #000000a0;
}
.join-title { font-family: var(--font-display); font-weight: 800; font-size: 21px; }
.join-sub { font-family: var(--font-mono); font-size: 12.5px; color: var(--ink-faint); margin-bottom: 14px; }
.join-row { display: flex; gap: 10px; }
.join-row .input.code { flex: 1; }
.join-row .btn { flex: 0 0 auto; padding-left: 22px; padding-right: 22px; }

.create-link {
  margin-top: 28px;
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
  padding-top: 18px;
  border-top: 1px solid var(--stroke);
  text-decoration: none;
  color: inherit;
}
.create-title { font-weight: 600; font-size: 13.5px; }
.create-sub { font-family: var(--font-mono); font-size: 11.5px; color: var(--ink-faint); flex: 1; }
.create-cta { font-family: var(--font-mono); font-size: 12px; color: var(--like); font-weight: 700; white-space: nowrap; }

@media (max-width: 480px) {
  .join-row { flex-direction: column; }
}
</style>
