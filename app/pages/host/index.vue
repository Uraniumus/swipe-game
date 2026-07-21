<script setup lang="ts">
onMounted(async () => {
  const res = await $fetch<{ code: string }>('/api/rooms', { method: 'POST' })
  await navigateTo(`/host/${res.code}/setup`, { replace: true })
})
</script>

<template>
  <div class="page-shell">
    <div class="loading">…</div>
  </div>
</template>
