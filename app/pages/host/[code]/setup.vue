<script setup lang="ts">
import type { PersonDTO, PublicRoomDTO } from '#shared/types'

const route = useRoute()
const code = (route.params.code as string).toUpperCase()
const { t } = useT()

const room = ref<PublicRoomDTO | null>(null)
const notFound = ref(false)
const loading = ref(true)
// undefined = modal closed, null = creating a new person, PersonDTO = editing
const editingPerson = ref<PersonDTO | null | undefined>(undefined)

async function refresh() {
  try {
    room.value = await $fetch<PublicRoomDTO>(`/api/rooms/${code}`)
  } catch {
    notFound.value = true
  }
}

onMounted(async () => {
  await refresh()
  loading.value = false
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
const isLive = computed(() => room.value && room.value.status !== 'lobby')

async function proceed() {
  await navigateTo(`/host/${code}`)
}
</script>

<template>
  <div class="page-shell">
    <header class="page">
      <div class="eyebrow">{{ t('setup.eyebrow') }}</div>
      <h1>{{ t('setup.title') }}</h1>
      <p class="page-sub">{{ t('setup.subtitle') }}</p>
    </header>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="notFound" class="loading">404</div>

    <div v-else class="browser">
      <div class="browser-bar">
        <div class="dot"></div><div class="dot"></div><div class="dot"></div>
        <div class="url">party.app/host/{{ code }}/setup</div>
      </div>
      <div class="browser-body">
        <p v-if="isLive" class="live-note">{{ t('setup.liveEditNote') }}</p>
        <div class="setup-head">
          <div>
            <h2>{{ t('setup.peopleHeading') }}</h2>
            <p>{{ t('setup.peopleCount', { people: room?.people.length ?? 0, photos: totalPhotos }) }}</p>
          </div>
          <button v-if="!isLive" class="btn primary" :disabled="!room?.people.length" @click="proceed">
            {{ t('setup.nextButton') }}
          </button>
          <button v-else class="btn subtle" @click="proceed">{{ t('setup.backToRoom') }}</button>
        </div>

        <div class="setup-grid">
          <div v-for="p in room?.people" :key="p.id" class="person-card-mini" @click="openEdit(p)">
            <div class="edit-hint">✎</div>
            <div class="pname">{{ p.name }}<template v-if="p.age">, {{ p.age }}</template></div>
            <div class="pmeta">{{ [p.location, p.education].filter(Boolean).join(' · ') || '—' }}</div>
            <div class="thumb-row">
              <div v-for="ph in p.photos" :key="ph.id" class="thumb"><img :src="ph.url" :alt="p.name" /></div>
              <div v-if="!p.photos.length" class="thumb add-mark">+</div>
            </div>
          </div>
          <div class="add-person" @click="openCreate">
            <div class="plus">+</div>
            <div>{{ t('setup.addPerson') }}</div>
          </div>
        </div>

        <p v-if="room && !room.people.length" class="hint">{{ t('setup.noPeopleHint') }}</p>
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

.live-note {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--gold);
  background: #ffcf5c14;
  border: 1px solid #ffcf5c33;
  padding: 8px 12px;
  border-radius: 10px;
  margin: 0 0 18px;
}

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
