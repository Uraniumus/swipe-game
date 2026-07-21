<script setup lang="ts">
import type { PersonDTO } from '#shared/types'

const props = defineProps<{
  code: string
  person?: PersonDTO | null
}>()

const emit = defineEmits<{ close: []; saved: []; deleted: [] }>()

const name = ref(props.person?.name ?? '')
const age = ref(props.person?.age?.toString() ?? '')
const location = ref(props.person?.location ?? '')
const description = ref(props.person?.description ?? '')
const lookingFor = ref(props.person?.lookingFor ?? '')
const funFact = ref(props.person?.funFact ?? '')
const joke = ref(props.person?.joke ?? '')

const newPhotos = ref<File[]>([])
const newPhotoUrls = computed(() => newPhotos.value.map((f) => URL.createObjectURL(f)))
// Local copy so a photo delete can update the UI immediately without waiting
// for the parent to refetch the whole room.
const existingPhotos = ref(props.person?.photos ?? [])

const saving = ref(false)
const deleting = ref(false)
const errorMessage = ref('')

async function deletePhoto(photoId: string) {
  if (!props.person) return
  const prev = existingPhotos.value
  existingPhotos.value = prev.filter((p) => p.id !== photoId)
  try {
    await $fetch(`/api/rooms/${props.code}/people/${props.person.id}/photos/${photoId}`, { method: 'DELETE' })
  } catch {
    existingPhotos.value = prev
    errorMessage.value = 'Не получилось удалить фото'
  }
}

async function deletePerson() {
  if (!props.person) return
  if (!confirm(`Удалить ${props.person.name} и все его фото?`)) return
  deleting.value = true
  try {
    await $fetch(`/api/rooms/${props.code}/people/${props.person.id}`, { method: 'DELETE' })
    emit('deleted')
  } catch {
    errorMessage.value = 'Не получилось удалить'
  } finally {
    deleting.value = false
  }
}

function onFilesSelected(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files) newPhotos.value.push(...Array.from(input.files))
  input.value = ''
}

async function save() {
  if (!name.value.trim()) {
    errorMessage.value = 'Укажи имя'
    return
  }
  saving.value = true
  errorMessage.value = ''
  try {
    const form = new FormData()
    form.append('name', name.value.trim())
    form.append('age', age.value)
    form.append('location', location.value)
    form.append('description', description.value)
    form.append('lookingFor', lookingFor.value)
    form.append('funFact', funFact.value)
    form.append('joke', joke.value)
    for (const file of newPhotos.value) form.append('photo', file)

    if (props.person) {
      await $fetch(`/api/rooms/${props.code}/people/${props.person.id}`, { method: 'PATCH', body: form })
    } else {
      await $fetch(`/api/rooms/${props.code}/people`, { method: 'POST', body: form })
    }
    emit('saved')
  } catch (e) {
    errorMessage.value = (e as { data?: { message?: string } })?.data?.message ?? 'Не получилось сохранить'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="modal-backdrop" @click.self="emit('close')">
    <div class="modal">
      <div class="modal-head">
        <h3>{{ person ? `Анкета: ${person.name}` : 'Новый человек' }}</h3>
        <button class="modal-close" @click="emit('close')">✕</button>
      </div>
      <div class="modal-body">
        <div class="thumb-row">
          <div v-for="p in existingPhotos" :key="p.id" class="thumb removable">
            <img :src="p.url" :alt="name" />
            <button type="button" class="thumb-del" title="Удалить фото" @click="deletePhoto(p.id)">✕</button>
          </div>
          <div v-for="(url, i) in newPhotoUrls" :key="i" class="thumb"><img :src="url" :alt="name" /></div>
          <label class="thumb add">
            +
            <input type="file" accept="image/*" multiple class="hidden-input" @change="onFilesSelected" />
          </label>
        </div>

        <div class="field-row">
          <div class="field"><label>Имя</label><input class="input" v-model="name" placeholder="Пётр" /></div>
          <div class="field age-field"><label>Возраст</label><input class="input" v-model="age" inputmode="numeric" placeholder="24" /></div>
        </div>
        <div class="field"><label>Локация</label><input class="input" v-model="location" placeholder="Москва" /></div>
        <div class="field"><label>Описание</label><textarea class="input" v-model="description" rows="3" /></div>

        <div class="modal-section-lbl">Дополнительно <span class="opt">необязательно, скрыто если пусто</span></div>
        <div class="field"><label>Ищу</label><input class="input" v-model="lookingFor" /></div>
        <div class="field"><label>Факт обо мне</label><input class="input" v-model="funFact" /></div>
        <div class="field"><label>Анекдот</label><textarea class="input" v-model="joke" rows="2" /></div>

        <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
      </div>
      <div class="modal-foot">
        <button v-if="person" class="btn danger" :disabled="deleting" @click="deletePerson">
          {{ deleting ? 'Удаляю…' : 'Удалить человека' }}
        </button>
        <div class="modal-foot-right">
          <button class="btn subtle" @click="emit('close')">Отмена</button>
          <button class="btn primary" :disabled="saving" @click="save">{{ saving ? 'Сохраняю…' : 'Сохранить' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: #08060ecc;
  backdrop-filter: blur(3px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 6vh 16px;
  overflow-y: auto;
  z-index: 50;
}
.modal {
  width: min(480px, 100%);
  background: var(--bg-elev);
  border: 1px solid var(--stroke);
  border-radius: 18px;
  box-shadow: 0 50px 90px -30px #000000b0;
  overflow: hidden;
}
.modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 20px;
  border-bottom: 1px solid var(--stroke);
}
.modal-head h3 { font-family: var(--font-display); font-size: 17px; margin: 0; }
.modal-close {
  width: 26px; height: 26px;
  border-radius: 8px;
  background: #ffffff0f;
  border: 1px solid var(--stroke);
  color: var(--ink-faint);
  display: grid;
  place-items: center;
  font-size: 13px;
}
.modal-body {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: 70vh;
  overflow-y: auto;
}
.field-row { display: flex; gap: 10px; }
.field-row .field { flex: 1; }
.age-field { max-width: 90px; }
.modal-section-lbl {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: .08em;
  text-transform: uppercase;
  color: var(--ink-faint);
  padding-top: 4px;
  border-top: 1px solid var(--stroke);
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.modal-section-lbl .opt { text-transform: none; letter-spacing: 0; color: var(--ink-faint); font-size: 10.5px; }
.modal-foot {
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  border-top: 1px solid var(--stroke);
}
.modal-foot-right { display: flex; gap: 10px; margin-left: auto; }
.btn.danger { background: transparent; border: 1px solid #ff5d8f55; color: var(--like); }
.error { color: var(--like); font-size: 12.5px; font-family: var(--font-mono); margin: 0; }

.thumb.removable { position: relative; }
.thumb-del {
  position: absolute;
  top: -6px; right: -6px;
  width: 18px; height: 18px;
  border-radius: 50%;
  border: none;
  background: var(--like);
  color: #2b0715;
  font-size: 10px;
  line-height: 1;
  display: grid;
  place-items: center;
}
</style>
