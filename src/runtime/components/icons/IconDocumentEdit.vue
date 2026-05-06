<template>
  <IconBase v-bind="$attrs">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7" />
    <polyline points="14 2 14 8 20 8" />
    <path d="M21.4 16.6a1.41 1.41 0 0 0-2 0l-5.4 5.4-1 4 4-1 5.4-5.4a1.41 1.41 0 0 0 0-2z" />
  </IconBase>
</template>

<script setup lang="ts">
import IconBase from './IconBase.vue'

defineOptions({ inheritAttrs: false })
</script>
