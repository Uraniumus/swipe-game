<script setup lang="ts">
import QRCode from 'qrcode'

const props = defineProps<{ value: string; size?: number }>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

async function render() {
  if (!canvasRef.value || !props.value) return
  await QRCode.toCanvas(canvasRef.value, props.value, {
    width: props.size ?? 120,
    margin: 1,
    // Light-on-transparent so it blends into the dark lobby card instead of
    // sitting in a white box.
    color: { dark: '#f4eefc', light: '#00000000' },
  })
}

onMounted(render)
watch(() => props.value, render)
</script>

<template>
  <canvas ref="canvasRef" class="qr-canvas"></canvas>
</template>

<style scoped>
.qr-canvas {
  border-radius: 12px;
  display: block;
}
</style>
