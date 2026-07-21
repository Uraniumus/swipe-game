<script setup lang="ts">
import type { PersonDTO, PublicRoomDTO } from '#shared/types'

const code = ref('')
const room = ref<PublicRoomDTO | null>(null)
const creatingRoom = ref(true)
// undefined = modal closed, null = creating a new person, PersonDTO = editing
const editingPerson = ref<PersonDTO | null | undefined>(undefined)

async function refresh() {
  if (!code.value) return
  room.value = await $fetch<PublicRoomDTO>(`/api/rooms/${code.value}`)
}

onMounted(async () => {
  const res = await $fetch<{ code: string }>('/api/rooms', { method: 'POST' })
  code.value = res.code
  creatingRoom.value = false
  await refresh()
})

function openCreate() {
  editingPerson.value = null
}
function openEdit(p: PersonDTO) {
  editingPerson.value = p
}
function closeModal() {
  editingPerson.value = undefined
}
async function onSaved() {
  editingPerson.value = undefined
  await refresh()
}
async function onDeleted() {
  editingPerson.value = undefined
  await refresh()
}

const totalPhotos = computed(() => room.value?.people.reduce((n, p) => n + p.photos.length, 0) ?? 0)

async function goToLobby() {
  await navigateTo(`/host/${code.value}`)
}
</script>

<template>
  <div class="page-shell">
    <header class="page">
      <div class="eyebrow">свайп-вечеринка · ведущая</div>
      <h1>Настройка игры</h1>
      <p class="page-sub">Добавь людей и по одному-несколько фото на каждого. Возраст, локация и описание — необязательны.</p>
    </header>

    <div v-if="creatingRoom" class="loading">Создаю комнату…</div>

    <div v-else class="browser">
      <div class="browser-bar">
        <div class="dot"></div><div class="dot"></div><div class="dot"></div>
        <div class="url">party.app/host/{{ code }}</div>
      </div>
      <div class="browser-body">
        <div class="setup-head">
          <div>
            <h2>Люди</h2>
            <p>{{ room?.people.length ?? 0 }} человек · {{ totalPhotos }} фото</p>
          </div>
          <button class="btn primary" :disabled="!room?.people.length" @click="goToLobby">Дальше — в лобби →</button>
        </div>

        <div class="setup-grid">
          <div v-for="p in room?.people" :key="p.id" class="person-card-mini" @click="openEdit(p)">
            <div class="edit-hint">✎</div>
            <div class="pname">{{ p.name }}<template v-if="p.age">, {{ p.age }}</template></div>
            <div class="pmeta">{{ p.location || '—' }}</div>
            <div class="thumb-row">
              <div v-for="ph in p.photos" :key="ph.id" class="thumb"><img :src="ph.url" :alt="p.name" /></div>
              <div v-if="!p.photos.length" class="thumb add-mark">+</div>
            </div>
          </div>
          <div class="add-person" @click="openCreate">
            <div class="plus">+</div>
            <div>добавить человека</div>
          </div>
        </div>

        <p v-if="room && !room.people.length" class="hint">Добавь хотя бы одного человека, чтобы перейти дальше.</p>
      </div>
    </div>

    <PersonEditorModal
      v-if="editingPerson !== undefined"
      :code="code"
      :person="editingPerson"
      @close="closeModal"
      @saved="onSaved"
      @deleted="onDeleted"
    />
  </div>
</template>

<style scoped>
.browser {
  width: 100%;
  border-radius: 16px;
  border: 1px solid var(--stroke);
  background: var(--bg-elev);
  box-shadow: 0 40px 80px -30px #00000090;
  overflow: hidden;
}
.browser-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--stroke);
  background: #1a1528;
}
.browser-bar .dot { width: 9px; height: 9px; border-radius: 50%; background: #3d3358; }
.browser-bar .url {
  margin-left: 8px;
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--ink-faint);
  background: #14101d;
  border: 1px solid var(--stroke);
  padding: 5px 12px;
  border-radius: 100px;
}
.browser-body { padding: 26px 28px 30px; }

.setup-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 20px;
  gap: 16px;
  flex-wrap: wrap;
}
.setup-head h2 { font-family: var(--font-display); font-size: 21px; margin: 0 0 4px; }
.setup-head p { margin: 0; color: var(--ink-faint); font-size: 13px; }

.setup-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 14px;
}
.person-card-mini {
  position: relative;
  cursor: pointer;
  background: var(--bg-card);
  border: 1px solid var(--stroke);
  border-radius: 14px;
  padding: 14px;
}
.person-card-mini .edit-hint {
  position: absolute;
  top: 12px; right: 12px;
  width: 22px; height: 22px;
  border-radius: 7px;
  background: #ffffff0f;
  border: 1px solid var(--stroke);
  display: grid;
  place-items: center;
  font-size: 11px;
  color: var(--ink-faint);
}
.person-card-mini .pname { font-weight: 600; font-size: 14px; margin-bottom: 3px; }
.person-card-mini .pmeta { font-family: var(--font-mono); font-size: 11px; color: var(--ink-faint); margin-bottom: 10px; }
.thumb.add-mark { border: 1.5px dashed var(--stroke); color: var(--ink-faint); background: transparent; }

.add-person {
  border: 1.5px dashed var(--stroke);
  border-radius: 14px;
  display: grid;
  place-items: center;
  min-height: 96px;
  color: var(--ink-faint);
  font-family: var(--font-mono);
  font-size: 12.5px;
  text-align: center;
  gap: 6px;
  cursor: pointer;
}
.add-person .plus { font-size: 20px; }

.hint {
  margin: 16px 0 0;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--ink-faint);
}
</style>
