<script setup lang="ts">
import type { PersonDTO } from '#shared/types'

const props = defineProps<{
  code: string
  person?: PersonDTO | null
}>()

const emit = defineEmits<{ close: []; saved: []; deleted: [] }>()
const { t } = useT()

let fieldIdSeq = 0
function nextFieldId() {
  fieldIdSeq += 1
  return `f${fieldIdSeq}`
}

const name = ref(props.person?.name ?? '')
const age = ref(props.person?.age?.toString() ?? '')
const location = ref(props.person?.location ?? '')
const education = ref(props.person?.education ?? '')
const description = ref(props.person?.description ?? '')
const customFields = ref(
  (props.person?.customFields ?? []).map((f) => ({ key: nextFieldId(), label: f.label, value: f.value })),
)

// Snapshot of what the form looked like on open, so we can warn before
// throwing away anything the host typed but never saved.
const initialSnapshot = {
  name: name.value,
  age: age.value,
  location: location.value,
  education: education.value,
  description: description.value,
  customFields: JSON.stringify(customFields.value.map((f) => ({ label: f.label, value: f.value }))),
}

function addCustomField() {
  customFields.value.push({ key: nextFieldId(), label: '', value: '' })
}
function removeCustomField(key: string) {
  customFields.value = customFields.value.filter((f) => f.key !== key)
}

// Newly picked photos go through a crop step before they're attached, so
// nothing lands on the person until the host has confirmed the framing.
const cropQueue = ref<File[]>([])
const fileToCrop = computed(() => cropQueue.value[0] ?? null)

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
    errorMessage.value = t('editor.errors.deletePhoto')
  }
}

function removeNewPhoto(index: number) {
  newPhotos.value = newPhotos.value.filter((_, i) => i !== index)
}

const isDirty = computed(() => {
  if (newPhotos.value.length > 0 || cropQueue.value.length > 0) return true
  if (name.value !== initialSnapshot.name) return true
  if (age.value !== initialSnapshot.age) return true
  if (location.value !== initialSnapshot.location) return true
  if (education.value !== initialSnapshot.education) return true
  if (description.value !== initialSnapshot.description) return true
  const currentFields = JSON.stringify(customFields.value.map((f) => ({ label: f.label, value: f.value })))
  return currentFields !== initialSnapshot.customFields
})

function requestClose() {
  if (isDirty.value && !confirm(t('editor.confirmDiscard'))) return
  emit('close')
}

async function deletePerson() {
  if (!props.person) return
  if (!confirm(t('editor.confirmDeletePerson', { name: props.person.name }))) return
  deleting.value = true
  try {
    await $fetch(`/api/rooms/${props.code}/people/${props.person.id}`, { method: 'DELETE' })
    emit('deleted')
  } catch {
    errorMessage.value = t('editor.errors.deletePerson')
  } finally {
    deleting.value = false
  }
}

function onFilesSelected(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files) cropQueue.value.push(...Array.from(input.files))
  input.value = ''
}

function onCropConfirmed(blob: Blob) {
  const original = cropQueue.value[0]
  cropQueue.value = cropQueue.value.slice(1)
  if (!original) return
  newPhotos.value.push(new File([blob], original.name, { type: blob.type || original.type }))
}
function onCropSkipped() {
  const original = cropQueue.value[0]
  cropQueue.value = cropQueue.value.slice(1)
  if (original) newPhotos.value.push(original)
}
function onCropCancelled() {
  cropQueue.value = cropQueue.value.slice(1)
}

async function save() {
  if (!name.value.trim()) {
    errorMessage.value = t('editor.errors.nameRequired')
    return
  }
  saving.value = true
  errorMessage.value = ''
  try {
    const form = new FormData()
    form.append('name', name.value.trim())
    form.append('age', age.value)
    form.append('location', location.value)
    form.append('education', education.value)
    form.append('description', description.value)
    form.append(
      'customFields',
      JSON.stringify(customFields.value.map((f) => ({ label: f.label.trim(), value: f.value.trim() }))),
    )
    for (const file of newPhotos.value) form.append('photo', file)

    if (props.person) {
      await $fetch(`/api/rooms/${props.code}/people/${props.person.id}`, { method: 'PATCH', body: form })
    } else {
      await $fetch(`/api/rooms/${props.code}/people`, { method: 'POST', body: form })
    }
    emit('saved')
  } catch {
    // The API's error text is only ever in Russian (an internal admin
    // message), so don't surface it directly — it would leak past i18n.
    errorMessage.value = t('editor.errors.save')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="modal-backdrop" @click.self="requestClose">
    <div class="modal">
      <div class="modal-head">
        <h3>{{ person ? t('editor.titleEdit', { name: person.name }) : t('editor.titleNew') }}</h3>
        <button class="modal-close" @click="requestClose">✕</button>
      </div>
      <div class="modal-body">
        <div class="thumb-row">
          <div v-for="p in existingPhotos" :key="p.id" class="thumb removable">
            <div class="thumb-img"><img :src="p.url" :alt="name" /></div>
            <button type="button" class="thumb-del" :title="t('editor.deletePhoto')" @click="deletePhoto(p.id)">✕</button>
          </div>
          <div v-for="(url, i) in newPhotoUrls" :key="i" class="thumb removable">
            <div class="thumb-img"><img :src="url" :alt="name" /></div>
            <button type="button" class="thumb-del" :title="t('editor.deletePhoto')" @click="removeNewPhoto(i)">✕</button>
          </div>
          <label class="thumb add">
            +
            <input type="file" accept="image/*" multiple class="hidden-input" @change="onFilesSelected" />
          </label>
        </div>

        <div class="field-row">
          <div class="field"><label>{{ t('editor.name') }}</label><input class="input" v-model="name" :placeholder="t('editor.namePlaceholder')" /></div>
          <div class="field age-field"><label>{{ t('editor.age') }}</label><input class="input" v-model="age" inputmode="numeric" placeholder="24" /></div>
        </div>
        <div class="field"><label>{{ t('editor.location') }}</label><input class="input" v-model="location" /></div>
        <div class="field"><label>{{ t('editor.education') }}</label><input class="input" v-model="education" /></div>
        <div class="field"><label>{{ t('editor.description') }}</label><textarea class="input" v-model="description" rows="3" /></div>

        <div class="modal-section-lbl">
          {{ t('editor.customFields') }}
          <span class="opt">{{ t('editor.customFieldsHint') }}</span>
        </div>
        <div v-for="f in customFields" :key="f.key" class="custom-field-row">
          <input class="input" v-model="f.label" :placeholder="t('editor.fieldLabelPlaceholder')" />
          <input class="input" v-model="f.value" :placeholder="t('editor.fieldValuePlaceholder')" />
          <button type="button" class="cf-del" :title="t('common.delete')" @click="removeCustomField(f.key)">✕</button>
        </div>
        <button type="button" class="btn ghost add-field-btn" @click="addCustomField">+ {{ t('editor.addField') }}</button>

        <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
      </div>
      <div class="modal-foot">
        <button v-if="person" class="btn danger" :disabled="deleting" @click="deletePerson">
          {{ deleting ? t('editor.deletingPerson') : t('editor.deletePerson') }}
        </button>
        <div class="modal-foot-right">
          <button class="btn subtle" @click="requestClose">{{ t('common.cancel') }}</button>
          <button class="btn primary" :disabled="saving" @click="save">{{ saving ? t('common.saving') : t('common.save') }}</button>
        </div>
      </div>
    </div>
  </div>

  <PhotoCropper
    v-if="fileToCrop"
    :file="fileToCrop"
    @confirm="onCropConfirmed"
    @skip="onCropSkipped"
    @cancel="onCropCancelled"
  />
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

/* thumbnails: the delete button must sit OUTSIDE the clipped/rounded image
   box, otherwise the image's own overflow:hidden clips the button away. */
.thumb.removable { overflow: visible; background: none; }
.thumb-img {
  width: 100%; height: 100%;
  border-radius: 9px;
  overflow: hidden;
  background: linear-gradient(135deg, #6a3ea1, #2c2350);
}
.thumb-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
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
  z-index: 2;
}

.custom-field-row { display: flex; gap: 8px; align-items: center; }
.custom-field-row .input:first-child { flex: 0 0 38%; }
.custom-field-row .input:last-child { flex: 1; }
.cf-del {
  flex: 0 0 auto;
  width: 26px; height: 26px;
  border-radius: 8px;
  background: #ffffff0f;
  border: 1px solid var(--stroke);
  color: var(--ink-faint);
  font-size: 11px;
}
.add-field-btn { align-self: flex-start; }
</style>
