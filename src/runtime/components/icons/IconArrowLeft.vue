<template>
  <IconBase v-bind="$attrs">
    <line
      x1="20"
      y1="12"
      x2="4"
      y2="12"
    />
    <polyline points="10 18 4 12 10 6" />
  </IconBase>
</template>

<script setup lang="ts">
import IconBase from './IconBase.vue'

defineOptions({ inheritAttrs: false })
</script>
