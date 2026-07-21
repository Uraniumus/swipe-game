<script setup lang="ts">
import { Cropper, type CropperResult } from 'vue-advanced-cropper'
import 'vue-advanced-cropper/dist/style.css'

const props = defineProps<{ file: File }>()
const emit = defineEmits<{ confirm: [blob: Blob]; skip: []; cancel: [] }>()
const { t } = useT()

const imageUrl = ref('')
watch(
  () => props.file,
  (file) => {
    if (imageUrl.value) URL.revokeObjectURL(imageUrl.value)
    imageUrl.value = URL.createObjectURL(file)
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  if (imageUrl.value) URL.revokeObjectURL(imageUrl.value)
})

const cropperRef = ref<InstanceType<typeof Cropper> | null>(null)
const confirming = ref(false)

function confirm() {
  const result = cropperRef.value?.getResult() as CropperResult | undefined
  const canvas = result?.canvas
  if (!canvas) {
    emit('skip')
    return
  }
  confirming.value = true
  canvas.toBlob(
    (blob) => {
      confirming.value = false
      if (blob) emit('confirm', blob)
      else emit('skip')
    },
    'image/jpeg',
    0.92,
  )
}
</script>

<template>
  <div class="crop-backdrop">
    <div class="crop-modal">
      <div class="crop-head">
        <h3>{{ t('cropper.title') }}</h3>
      </div>
      <p class="crop-hint">{{ t('cropper.hint') }}</p>
      <div class="crop-stage">
        <Cropper
          v-if="imageUrl"
          ref="cropperRef"
          class="cropper"
          :src="imageUrl"
          :stencil-props="{ aspectRatio: 3 / 4 }"
          image-restriction="stencil"
        />
      </div>
      <div class="crop-foot">
        <button type="button" class="btn subtle" @click="emit('cancel')">{{ t('cropper.cancel') }}</button>
        <button type="button" class="btn ghost" @click="emit('skip')">{{ t('cropper.useOriginal') }}</button>
        <button type="button" class="btn primary" :disabled="confirming" @click="confirm">{{ t('cropper.confirm') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.crop-backdrop {
  position: fixed;
  inset: 0;
  background: #050308e0;
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 80;
}
.crop-modal {
  width: min(420px, 100%);
  background: var(--bg-elev);
  border: 1px solid var(--stroke);
  border-radius: 18px;
  box-shadow: 0 50px 90px -30px #000000c0;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.crop-head h3 { font-family: var(--font-display); font-size: 16px; margin: 0; }
.crop-hint { font-size: 12.5px; color: var(--ink-faint); line-height: 1.5; margin: 0; }
.crop-stage {
  background: #000;
  border-radius: 12px;
  overflow: hidden;
  aspect-ratio: 4 / 3;
}
.cropper { height: 100%; width: 100%; }
.crop-foot { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
</style>
