<script setup lang="ts">
const joinCode = ref('')

function goJoin() {
  const code = joinCode.value.trim().toUpperCase()
  if (code) navigateTo(`/play/${code}`)
}
</script>

<template>
  <div class="page-shell landing">
    <header class="page">
      <div class="eyebrow">свайп-вечеринка</div>
      <h1>Кого залайкают, а кого захейтят?</h1>
      <p class="page-sub">
        Собери людей и фото, запусти игру на общем экране — друзья подключаются с телефонов по коду и свайпают
        карточки. В конце — таблица с самым залайканным и самым захейченным.
      </p>
    </header>

    <div class="cards">
      <NuxtLink to="/host" class="option-card">
        <div class="opt-title">Я ведущая</div>
        <div class="opt-sub">Настроить игру и показать её на общем экране</div>
        <div class="opt-cta">Создать игру →</div>
      </NuxtLink>

      <div class="option-card">
        <div class="opt-title">Я игрок</div>
        <div class="opt-sub">Есть код комнаты от ведущей</div>
        <div class="field">
          <input class="input code" v-model="joinCode" placeholder="FL8K2" maxlength="6" @keyup.enter="goJoin" />
        </div>
        <button class="btn primary" style="width: 100%" @click="goJoin">Войти →</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.landing { max-width: 720px; }
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}
.option-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--bg-elev);
  border: 1px solid var(--stroke);
  border-radius: 18px;
  padding: 22px;
  text-decoration: none;
  color: inherit;
}
.opt-title { font-family: var(--font-display); font-weight: 800; font-size: 18px; }
.opt-sub { font-family: var(--font-mono); font-size: 12px; color: var(--ink-faint); line-height: 1.5; margin-bottom: 4px; }
.opt-cta { margin-top: auto; font-family: var(--font-mono); font-size: 13px; color: var(--like); font-weight: 700; }
</style>
