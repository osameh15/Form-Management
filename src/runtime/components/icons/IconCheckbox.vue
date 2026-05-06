<template>
  <IconBase v-bind="$attrs">
    <rect
      x="3"
      y="3"
      width="18"
      height="18"
      rx="2"
      ry="2"
    />
    <polyline points="9 12 11 14 15 10" />
  </IconBase>
</template>

<script setup lang="ts">
import IconBase from './IconBase.vue'

defineOptions({ inheritAttrs: false })
</script>
